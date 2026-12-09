// rag-ops: operaciones del asistente para CI y mantenimiento. Requiere `x-ops-token`.
//
//   POST /rag-ops/sync    { documents, structured }  sincroniza la base y genera embeddings
//   POST /rag-ops/judge   { question, answer, evidence, reference? }  evaluación con el modelo como juez
//   GET  /rag-ops/report?days=7  preguntas sin buena respuesta (agrupadas) y métricas de uso
//
// La API key del modelo vive solo acá (Supabase): GitHub Actions solo conoce OPS_TOKEN.
import { db, rpc } from '../_shared/db.ts';
import { hasOpsToken, json } from '../_shared/http.ts';
import { embedPending } from '../_shared/knowledge.ts';
import { Llm, LlmError, requireApiKey } from '../_shared/llm.ts';

// ------------------------------------------------------------------
// /sync
// ------------------------------------------------------------------
async function sync(body: Record<string, unknown>) {
  const documents = body.documents;
  const structured = body.structured;
  if (!Array.isArray(documents) || !documents.length || !structured || typeof structured !== 'object') {
    return json({ error: 'bad_request', detail: 'documents (array) and structured (object) are required' }, 400);
  }
  const docs = await rpc<Record<string, number>>('rag_sync', { docs: documents });
  const tables = await rpc<Record<string, number>>('rag_sync_structured', { payload: structured });
  const embeddings = await embedPending(new Llm(requireApiKey()), 6);
  const kbVersion = await rpc<string>('rag_kb_version', {});
  return json({ documents: docs, structured: tables, embeddings, kb_version: kbVersion });
}

// ------------------------------------------------------------------
// /judge
// ------------------------------------------------------------------
const JUDGE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    faithfulness: { type: 'NUMBER', description: '0–1: share of the answer claims supported by the evidence.' },
    relevance: { type: 'NUMBER', description: '0–1: how directly the answer addresses the question.' },
    correctness: { type: 'NUMBER', description: '0–1: agreement with the reference answer (1 if no reference).' },
    unsupported_claims: { type: 'ARRAY', items: { type: 'STRING' } },
    notes: { type: 'STRING' },
  },
  required: ['faithfulness', 'relevance', 'correctness', 'unsupported_claims', 'notes'],
};

async function judge(body: Record<string, unknown>) {
  const question = String(body.question ?? '').slice(0, 2000);
  const answer = String(body.answer ?? '').slice(0, 4000);
  const reference = body.reference ? String(body.reference).slice(0, 2000) : '';
  const evidence = Array.isArray(body.evidence)
    ? body.evidence
        .slice(0, 20)
        .map((e: Record<string, unknown>) => `[${e.n}] ${e.title}\n${String(e.text ?? '').slice(0, 1500)}`)
        .join('\n\n')
    : '';
  if (!question || !answer) return json({ error: 'bad_request' }, 400);

  const llm = new Llm(requireApiKey());
  const scores = await llm.generateJson<Record<string, unknown>>({
    system:
      'You are a strict evaluator of a retrieval-augmented assistant. Score the ANSWER against the EVIDENCE it was given. ' +
      'faithfulness: penalize any claim not supported by the evidence (an honest "I don\'t have that detail" is faithful). ' +
      'relevance: does it answer what was asked. correctness: compare with the REFERENCE when present (an answer that ' +
      'correctly says the information is missing matches a reference that says so). Be calibrated; list unsupported claims verbatim.',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `QUESTION:\n${question}\n\nANSWER:\n${answer}\n\nREFERENCE:\n${reference || '(none)'}\n\nEVIDENCE:\n${evidence || '(none)'}`,
          },
        ],
      },
    ],
    schema: JUDGE_SCHEMA,
    temperature: 0,
    maxOutputTokens: 600,
  });
  return json({ ...scores, model: llm.model });
}

// ------------------------------------------------------------------
// /report
// ------------------------------------------------------------------
interface QuestionRow {
  created_at: string;
  question: string;
  top_score: number | null;
  mode: string;
  cached: boolean;
  latency_ms: number | null;
  llm_calls: number | null;
  tools: string[] | null;
  flags: string[] | null;
  embedding: string | null;
}

const parseVector = (v: string | null) => (v ? (JSON.parse(v) as number[]) : null);
const cosine = (a: number[], b: number[]) => {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
};
const percentile = (values: number[], p: number) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
};

/** Una pregunta "sin buena respuesta": el agente marcó un dato faltante, falló, o la búsqueda trajo poco. */
const isGap = (q: QuestionRow) =>
  (q.flags ?? []).some((f) => f.startsWith('missing:') || f === 'error') || (q.mode === 'chat' && !q.cached && (q.top_score ?? 1) < 0.55 && !(q.flags ?? []).some((f) => f === 'off_topic' || f === 'greeting'));

async function report(url: URL) {
  const days = Math.min(Math.max(Number(url.searchParams.get('days') ?? 7) || 7, 1), 90);
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const { data, error } = await db
    .from('rag_questions')
    .select('created_at, question, top_score, mode, cached, latency_ms, llm_calls, tools, flags, embedding')
    .eq('is_eval', false)
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as QuestionRow[];

  // Agrupación simple: cada pregunta se suma al primer grupo cuyo representante se le parezca (coseno ≥ 0.82).
  const clusters: { vector: number[] | null; questions: QuestionRow[] }[] = [];
  for (const q of rows.filter(isGap)) {
    const v = parseVector(q.embedding);
    const target = v ? clusters.find((c) => c.vector && cosine(c.vector, v) >= 0.82) : undefined;
    if (target) target.questions.push(q);
    else clusters.push({ vector: v, questions: [q] });
  }

  const latencies = rows.map((r) => r.latency_ms).filter((v): v is number => typeof v === 'number');
  const toolCounts: Record<string, number> = {};
  rows.forEach((r) => (r.tools ?? []).forEach((t) => (toolCounts[t] = (toolCounts[t] ?? 0) + 1)));

  return json({
    days,
    totals: {
      questions: rows.length,
      fit_analyses: rows.filter((r) => r.mode === 'fit').length,
      cached: rows.filter((r) => r.cached).length,
      errors: rows.filter((r) => (r.flags ?? []).includes('error')).length,
      repaired: rows.filter((r) => (r.flags ?? []).includes('repaired')).length,
      latency_p50_ms: percentile(latencies, 50),
      latency_p90_ms: percentile(latencies, 90),
      avg_llm_calls: rows.length ? Math.round((rows.reduce((s, r) => s + (r.llm_calls ?? 0), 0) / rows.length) * 10) / 10 : 0,
      tools: toolCounts,
    },
    gaps: clusters
      .map((c) => ({
        count: c.questions.length,
        example: c.questions[0].question,
        questions: c.questions.slice(0, 5).map((q) => q.question),
        missing: [...new Set(c.questions.flatMap((q) => (q.flags ?? []).filter((f) => f.startsWith('missing:')).map((f) => f.slice(8))))],
        top_score: Math.max(...c.questions.map((q) => q.top_score ?? 0)),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20),
  });
}

// ------------------------------------------------------------------
// HTTP
// ------------------------------------------------------------------
Deno.serve(async (req) => {
  if (!(await hasOpsToken(req))) return json({ error: 'unauthorized' }, 401);
  const url = new URL(req.url);
  const route = url.pathname.split('/').filter(Boolean).pop();
  try {
    if (route === 'report' && req.method === 'GET') return await report(url);
    if (req.method !== 'POST') return json({ error: 'not_found' }, 404);
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return json({ error: 'bad_request' }, 400);
    if (route === 'sync') return await sync(body);
    if (route === 'judge') return await judge(body);
    return json({ error: 'not_found' }, 404);
  } catch (e) {
    console.error(e);
    const status = e instanceof LlmError && e.quota ? 429 : 500;
    return json({ error: status === 429 ? 'quota_exceeded' : 'failed', detail: String(e).slice(0, 300) }, status);
  }
});
