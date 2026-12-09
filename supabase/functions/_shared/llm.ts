// Cliente mínimo del LLM y de embeddings (API REST de Gemini), con modelos de
// respaldo, timeouts, salida JSON con esquema y conteo de llamadas para telemetría.

const API = 'https://generativelanguage.googleapis.com/v1beta/models';
const EMBED_MODEL = Deno.env.get('GEMINI_EMBED_MODEL') ?? 'gemini-embedding-001';
export const EMBED_DIMS = 768;
// Flash-Lite primero: más rápido y con menos saturación en el plan gratuito.
const CHAT_MODELS = (Deno.env.get('GEMINI_CHAT_MODELS') ?? 'gemini-flash-lite-latest,gemini-flash-latest')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);
/** Estados que justifican probar el modelo siguiente. */
const RETRYABLE = new Set([404, 429, 500, 503]);

export type Part =
  | { text: string; thought?: boolean }
  | { functionCall: { name: string; args?: Record<string, unknown> }; thoughtSignature?: string }
  | { functionResponse: { name: string; response: Record<string, unknown> } }
  | Record<string, unknown>;
export interface Content {
  role: 'user' | 'model';
  parts: Part[];
}
export interface FunctionDeclaration {
  name: string;
  description: string;
  parameters?: Record<string, unknown>;
}
export interface FunctionCall {
  name: string;
  args: Record<string, unknown>;
}

export interface GenerateOptions {
  system?: string;
  contents: Content[];
  tools?: FunctionDeclaration[];
  /** AUTO: el modelo decide; NONE: obliga a responder con texto. */
  toolMode?: 'AUTO' | 'NONE';
  /** Esquema OpenAPI (tipos en mayúscula) para obtener JSON válido. */
  schema?: Record<string, unknown>;
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
}
export interface GenerateResult {
  /** El turno del modelo tal cual: se devuelve así en la conversación (incluye firmas de razonamiento). */
  content: Content;
  text: string;
  calls: FunctionCall[];
  model: string;
}

export class LlmError extends Error {
  constructor(
    message: string,
    readonly status: number | 'timeout',
  ) {
    super(message);
  }
  get quota() {
    return this.status === 429;
  }
}

async function fetchJson(url: string, body: unknown, apiKey: string, timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await res.text();
    if (!res.ok) throw new LlmError(`${res.status}: ${text.slice(0, 300)}`, res.status);
    return JSON.parse(text);
  } catch (e) {
    if (e instanceof LlmError) throw e;
    if (controller.signal.aborted) throw new LlmError(`timeout after ${timeoutMs}ms`, 'timeout');
    throw new LlmError(String(e), 500);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Una instancia por pedido: lleva la cuenta de llamadas y del último modelo usado.
 */
export class Llm {
  calls = 0;
  model = '';

  constructor(private readonly apiKey: string) {}

  async generate(opts: GenerateOptions): Promise<GenerateResult> {
    const body: Record<string, unknown> = {
      contents: opts.contents,
      generationConfig: {
        temperature: opts.temperature ?? 0.2,
        maxOutputTokens: opts.maxOutputTokens ?? 1024,
        ...(opts.schema ? { responseMimeType: 'application/json', responseSchema: opts.schema } : {}),
      },
    };
    if (opts.system) body.systemInstruction = { parts: [{ text: opts.system }] };
    if (opts.tools?.length) {
      body.tools = [{ functionDeclarations: opts.tools }];
      body.toolConfig = { functionCallingConfig: { mode: opts.toolMode ?? 'AUTO' } };
    }

    let last: LlmError | undefined;
    for (const model of CHAT_MODELS) {
      const started = Date.now();
      try {
        this.calls++;
        const data = await fetchJson(`${API}/${model}:generateContent`, body, this.apiKey, opts.timeoutMs ?? 20_000);
        const candidate = data?.candidates?.[0];
        const content: Content = candidate?.content?.parts
          ? { role: 'model', parts: candidate.content.parts }
          : { role: 'model', parts: [] };
        const text = content.parts
          .filter((p): p is { text: string } => typeof (p as { text?: unknown }).text === 'string' && !(p as { thought?: boolean }).thought)
          .map((p) => p.text)
          .join('')
          .trim();
        const calls = content.parts
          .filter((p): p is { functionCall: { name: string; args?: Record<string, unknown> } } => 'functionCall' in p)
          .map((p) => ({ name: p.functionCall.name, args: p.functionCall.args ?? {} }));
        this.model = model;
        console.log(`llm ${model} ${Date.now() - started}ms calls=${calls.length} finish=${candidate?.finishReason}`);
        return { content, text, calls, model };
      } catch (e) {
        last = e instanceof LlmError ? e : new LlmError(String(e), 500);
        console.warn(`llm ${model} failed: ${last.message}`);
        if (last.status !== 'timeout' && !RETRYABLE.has(last.status)) break;
      }
    }
    throw last ?? new LlmError('no models configured', 500);
  }

  /** Igual que generate, pero devuelve el JSON ya parseado según el esquema. */
  async generateJson<T>(opts: GenerateOptions & { schema: Record<string, unknown> }): Promise<T> {
    const res = await this.generate(opts);
    try {
      return JSON.parse(res.text) as T;
    } catch {
      throw new LlmError(`invalid JSON from ${res.model}: ${res.text.slice(0, 200)}`, 500);
    }
  }

  async embed(text: string, taskType: 'RETRIEVAL_QUERY' | 'RETRIEVAL_DOCUMENT' = 'RETRIEVAL_QUERY'): Promise<number[]> {
    const [vector] = await this.embedMany([{ text }], taskType);
    return vector;
  }

  /** Varios textos en una sola llamada (batchEmbedContents). */
  async embedMany(
    items: { text: string; title?: string }[],
    taskType: 'RETRIEVAL_QUERY' | 'RETRIEVAL_DOCUMENT' = 'RETRIEVAL_QUERY',
  ): Promise<number[][]> {
    if (!items.length) return [];
    const data = await fetchJson(
      `${API}/${EMBED_MODEL}:batchEmbedContents`,
      {
        requests: items.map((item) => ({
          model: `models/${EMBED_MODEL}`,
          content: { parts: [{ text: item.text }] },
          taskType,
          ...(item.title && taskType === 'RETRIEVAL_DOCUMENT' ? { title: item.title } : {}),
          outputDimensionality: EMBED_DIMS,
        })),
      },
      this.apiKey,
      15_000,
    );
    return data.embeddings.map((e: { values: number[] }) => e.values);
  }
}

export function requireApiKey(): string {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) throw new Error('GEMINI_API_KEY no está configurada');
  return key;
}
