// rag-agent: asistente del portfolio con herramientas.
//
//  1. Valida origen, entrada y límites de uso.
//  2. Entiende el mensaje: lo reescribe para que se entienda solo, detecta idioma e intención.
//  3. Según la intención:
//     - perfil  → caché semántica (primeras preguntas) o agente con herramientas
//                 (búsqueda híbrida + reordenamiento, datos estructurados, GitHub)
//                 → verificación de afirmaciones → respuesta con citas [n];
//     - puesto  → extracción de requisitos → evidencia por requisito → tabla de encaje;
//     - saludo / fuera de tema → respuesta fija (sin gastar llamadas).
//  4. Responde en streaming (NDJSON) con los pasos a medida que ocurren.
//  5. Registra telemetría anónima (sin IP) para medir y detectar preguntas sin respuesta.
//
// Eventos: meta · step · delta · citations · fit · done · error (y debug en evaluaciones).
import { db, rpc, toVector } from '../_shared/db.ts';
import { clientIp, corsHeaders, hasOpsToken, isAllowedOrigin, json, sha256 } from '../_shared/http.ts';
import { Llm, LlmError } from '../_shared/llm.ts';
import { runAgent } from './agent.ts';
import { Citation } from './evidence.ts';
import { NotAJobError, runFit } from './fit.ts';
import { Grounding, verify } from './grounding.ts';
import type { AgentEvent, ChatMessage, Lang, Mode, StepTool, Trace } from './types.ts';
import { CANNED, understand } from './understand.ts';

const RATE_SALT = Deno.env.get('RATE_SALT') ?? 'portfolio-rag';
const MAX_MESSAGES = 12;
const MAX_CHARS = 800;
const MAX_POSTING_CHARS = 6000;
const MIN_POSTING_CHARS = 80;
const CACHE_SIMILARITY = 0.95;

// ------------------------------------------------------------------
// Entrada
// ------------------------------------------------------------------
interface Input {
  lang: Lang;
  mode: Mode;
  messages: ChatMessage[];
}

function parseBody(body: unknown): Input | null {
  if (!body || typeof body !== 'object') return null;
  const { lang, messages, mode = 'chat' } = body as Record<string, unknown>;
  if (lang !== 'es' && lang !== 'en') return null;
  if (mode !== 'chat' && mode !== 'fit') return null;
  if (!Array.isArray(messages) || messages.length === 0) return null;
  const clean: ChatMessage[] = [];
  for (const m of messages.slice(-MAX_MESSAGES)) {
    if (!m || typeof m !== 'object') return null;
    const { role, content } = m as Record<string, unknown>;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') return null;
    const limit = role === 'assistant' ? MAX_CHARS * 3 : MAX_POSTING_CHARS;
    const text = content.trim().slice(0, limit);
    if (text) clean.push({ role, content: text });
  }
  if (!clean.length || clean[clean.length - 1].role !== 'user') return null;
  const last = clean[clean.length - 1].content;
  if (mode === 'fit' && last.length < MIN_POSTING_CHARS) return null;
  // Fuera del modo puesto, los mensajes del historial se recortan al límite normal,
  // salvo el último, que puede ser una descripción de puesto pegada en el chat.
  for (let i = 0; i < clean.length - 1; i++) {
    if (clean[i].role === 'user') clean[i] = { ...clean[i], content: clean[i].content.slice(0, MAX_CHARS) };
  }
  return { lang, mode, messages: clean };
}

// ------------------------------------------------------------------
// Límites de uso: por IP (hora y día) y global (día). El análisis de
// puestos consume más llamadas y tiene su propio límite.
// ------------------------------------------------------------------
async function withinLimits(req: Request, heavy: boolean): Promise<boolean> {
  const ipKey = (await sha256(`${RATE_SALT}:${clientIp(req)}`)).slice(0, 32);
  const checks: [string, number, number][] = [
    [`ip-h:${ipKey}`, 3600, 20],
    [`ip-d:${ipKey}`, 86400, 60],
    ['global-d', 86400, 300],
  ];
  if (heavy) checks.push([`fit-h:${ipKey}`, 3600, 5], ['fit-global-d', 86400, 60]);
  for (const [key, windowSeconds, limit] of checks) {
    const allowed = await rpc<boolean>('rag_hit', { p_key: key, p_window_seconds: windowSeconds, p_limit: limit });
    if (!allowed) return false;
  }
  return true;
}

// ------------------------------------------------------------------
// Telemetría
// ------------------------------------------------------------------
interface Telemetry {
  lang: Lang;
  mode: Mode;
  question: string;
  cached: boolean;
  isEval: boolean;
  started: number;
  llm: Llm;
  trace: Trace;
  grounding?: Grounding;
  answer?: string;
  embedding?: number[];
}

function logQuestion(r: Telemetry): Promise<void> {
  const topScore = Math.max(0, ...r.trace.retrieved.map((x) => x.similarity));
  return db
    .from('rag_questions')
    .insert({
      lang: r.lang,
      question: r.question.slice(0, 500),
      top_score: topScore,
      mode: r.mode,
      cached: r.cached,
      is_eval: r.isEval,
      model: r.llm.model || null,
      latency_ms: Date.now() - r.started,
      llm_calls: r.llm.calls,
      tools: r.trace.tools,
      flags: r.trace.flags,
      retrieved: r.trace.retrieved.slice(0, 20),
      grounding: r.grounding ?? null,
      answer_chars: r.answer?.length ?? 0,
      embedding: r.embedding ? toVector(r.embedding) : null,
    })
    .then(({ error }) => {
      if (error) console.warn('log question', error.message);
    });
}

// ------------------------------------------------------------------
// Caché semántica (solo primeras preguntas: sin historial, la respuesta no depende del contexto)
// ------------------------------------------------------------------
interface CacheHit {
  answer: string;
  citations: Citation[];
  steps: { tool: StepTool; arg?: string }[];
}

async function cacheLookup(vector: number[], lang: Lang): Promise<CacheHit | null> {
  try {
    const rows = await rpc<CacheHit[]>('rag_cache_lookup', {
      query_embedding: toVector(vector),
      match_lang: lang,
      min_similarity: CACHE_SIMILARITY,
    });
    return rows?.[0] ?? null;
  } catch (e) {
    console.warn('cache lookup', String(e));
    return null;
  }
}

async function cacheStore(question: string, vector: number[], lang: Lang, answer: string, citations: Citation[], steps: CacheHit['steps']) {
  try {
    const kbVersion = await rpc<string>('rag_kb_version', {});
    const { error } = await db.from('rag_answer_cache').insert({
      lang,
      kb_version: kbVersion,
      question: question.slice(0, 500),
      embedding: toVector(vector),
      answer,
      citations,
      steps,
    });
    if (error) console.warn('cache store', error.message);
  } catch (e) {
    console.warn('cache store', String(e));
  }
}

// ------------------------------------------------------------------
// Orquestación
// ------------------------------------------------------------------
async function handle(input: Input, isEval: boolean, emit: (e: AgentEvent) => void, signal: AbortSignal, apiKey: string) {
  const started = Date.now();
  const llm = new Llm(apiKey);
  let stepId = 0;
  const shownSteps: CacheHit['steps'] = [];
  const trace: Trace = {
    emit,
    tools: [],
    flags: [],
    retrieved: [],
    step: async (tool, arg, fn) => {
      const id = ++stepId;
      const t0 = Date.now();
      emit({ type: 'step', id, tool, status: 'start', arg });
      try {
        return await fn();
      } finally {
        emit({ type: 'step', id, tool, status: 'done', arg, ms: Date.now() - t0 });
        if (tool !== 'understand' && tool !== 'cache') shownSteps.push({ tool, ...(arg ? { arg } : {}) });
      }
    },
  };
  const last = input.messages[input.messages.length - 1].content;
  const record: Telemetry = { lang: input.lang, mode: input.mode, question: last, cached: false, isEval, started, llm, trace };

  try {
    // --- Puesto explícito
    if (input.mode === 'fit') return await fitFlow(last);

    // --- Entender
    const u = await trace.step('understand', undefined, () => understand(llm, input.messages, input.lang));
    record.lang = u.lang;
    emit({ type: 'meta', mode: u.intent === 'job_fit' ? 'fit' : 'chat', lang: u.lang });

    if (u.intent === 'job_fit' && last.length >= MIN_POSTING_CHARS * 3) {
      record.mode = 'fit';
      return await fitFlow(last);
    }
    if (u.intent === 'off_topic' || u.intent === 'greeting') {
      trace.flags.push(u.intent);
      const text = CANNED[u.intent][u.lang];
      record.answer = text;
      emit({ type: 'delta', text });
      emit({ type: 'done' });
      return;
    }

    // --- Caché (primera pregunta)
    const firstTurn = input.messages.length === 1;
    let vector: number[] | undefined;
    if (firstTurn) {
      try {
        vector = await llm.embed(u.standalone);
        record.embedding = vector;
      } catch (e) {
        console.warn('embed question', String(e));
      }
    }
    if (vector && !isEval) {
      const hit = await trace.step('cache', undefined, () => cacheLookup(vector!, u.lang));
      if (hit) {
        record.cached = true;
        record.answer = hit.answer;
        let id = stepId;
        for (const s of hit.steps) emit({ type: 'step', id: ++id, tool: s.tool, status: 'done', arg: s.arg });
        emit({ type: 'delta', text: hit.answer });
        emit({ type: 'citations', items: hit.citations });
        emit({ type: 'done', cached: true });
        return;
      }
    }

    // --- Agente
    const result = await runAgent(llm, input.messages, u.standalone, u.lang, trace, signal);
    const conversation = input.messages.map((m) => m.content).join('\n');
    const checked = await verify(llm, result.text, result.evidence, conversation, u.lang, trace);
    record.grounding = checked.grounding;
    const { text, citations } = result.evidence.finalize(checked.text);
    record.answer = text;

    emit({ type: 'delta', text });
    emit({ type: 'citations', items: citations });
    if (isEval) {
      emit({
        type: 'debug',
        data: {
          standalone: u.standalone,
          intent: u.intent,
          tools: trace.tools,
          retrieved: trace.retrieved.map((r) => r.id),
          evidence: result.evidence.all.map((e) => ({ n: e.n, title: e.title, text: e.text.slice(0, 2000) })),
          raw_answer: checked.text,
          grounding: checked.grounding,
          llm_calls: llm.calls,
        },
      });
    }
    emit({ type: 'done' });

    const missing = trace.flags.some((f) => f.startsWith('missing:'));
    if (firstTurn && vector && !isEval && !missing && citations.length && !checked.grounding.remaining.length) {
      await cacheStore(u.standalone, vector, u.lang, text, citations, shownSteps);
    }
  } catch (e) {
    if (signal.aborted) return;
    console.error(e);
    trace.flags.push('error');
    emit({ type: 'error', code: e instanceof LlmError && e.quota ? 'quota_exceeded' : 'unavailable' });
  } finally {
    await logQuestion(record);
  }

  async function fitFlow(posting: string) {
    try {
      const fit = await runFit(llm, posting, input.lang, trace);
      record.lang = fit.lang;
      emit({ type: 'meta', mode: 'fit', lang: fit.lang });
      const { groups, citations } = fit.evidence.renumber(fit.report.rows.map((r) => r.citations));
      const report = { ...fit.report, rows: fit.report.rows.map((r, i) => ({ ...r, citations: groups[i] })) };
      record.answer = report.summary;
      emit({ type: 'fit', report });
      emit({ type: 'delta', text: report.summary });
      emit({ type: 'citations', items: citations });
      if (isEval) emit({ type: 'debug', data: { tools: trace.tools, retrieved: trace.retrieved.map((r) => r.id), llm_calls: llm.calls } });
      emit({ type: 'done' });
    } catch (e) {
      if (!(e instanceof NotAJobError)) throw e;
      trace.flags.push('not_a_job');
      const text =
        input.lang === 'es'
          ? 'No encontré requisitos en ese texto. Pegá la descripción del puesto (responsabilidades, stack, seniority) y lo analizo requisito por requisito.'
          : 'I couldn’t find requirements in that text. Paste the job description (responsibilities, stack, seniority) and I’ll go through it requirement by requirement.';
      record.answer = text;
      emit({ type: 'delta', text });
      emit({ type: 'done' });
    }
  }
}

// ------------------------------------------------------------------
// HTTP
// ------------------------------------------------------------------
Deno.serve(async (req) => {
  const origin = req.headers.get('origin') ?? '';
  const isEval = await hasOpsToken(req);
  if (!isEval && !isAllowedOrigin(origin)) return json({ error: 'forbidden_origin' }, 403);
  const cors = origin && isAllowedOrigin(origin) ? corsHeaders(origin) : {};
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, cors);

  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) return json({ error: 'not_configured' }, 503, cors);

  let input: Input | null;
  try {
    input = parseBody(await req.json());
  } catch {
    input = null;
  }
  if (!input) return json({ error: 'bad_request' }, 400, cors);

  if (!isEval) {
    try {
      const heavy = input.mode === 'fit' || input.messages[input.messages.length - 1].content.length > MAX_CHARS;
      if (!(await withinLimits(req, heavy))) return json({ error: 'rate_limited' }, 429, cors);
    } catch (e) {
      console.error(e);
      return json({ error: 'unavailable' }, 503, cors);
    }
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let open = true;
      const emit = (event: AgentEvent) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
        } catch {
          open = false;
        }
      };
      try {
        await handle(input!, isEval, emit, req.signal, apiKey);
      } finally {
        open = false;
        try {
          controller.close();
        } catch {
          /* el cliente ya cortó */
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      ...cors,
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
});
