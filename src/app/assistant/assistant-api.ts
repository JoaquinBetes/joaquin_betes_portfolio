import { Lang } from '../interfaces/i18n';

/**
 * Endpoint público de la Edge Function `rag-agent` (Supabase).
 * No es un secreto: la función valida el origen y aplica límites de uso,
 * y la API key del modelo vive solo del lado del servidor.
 */
export const ASSISTANT_URL = 'https://thramlmboalxqiotmcbr.supabase.co/functions/v1/rag-agent';

/** Límites de entrada (la función aplica los mismos). */
export const MAX_QUESTION_CHARS = 800;
export const MAX_POSTING_CHARS = 6000;
export const MIN_POSTING_CHARS = 80;

/** chat: preguntas sobre el perfil · fit: análisis de una descripción de puesto. */
export type AssistantMode = 'chat' | 'fit';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

/** Pasos que el agente informa mientras trabaja (la interfaz los traduce). */
export type StepTool =
  | 'understand'
  | 'cache'
  | 'search_portfolio'
  | 'technology_usage'
  | 'list_projects'
  | 'career_timeline'
  | 'github_activity'
  | 'report_missing_info'
  | 'extract_requirements'
  | 'gather_evidence'
  | 'assess_fit'
  | 'verify';

export interface StepEvent {
  type: 'step';
  id: number;
  tool: StepTool;
  status: 'start' | 'done';
  arg?: string;
  ms?: number;
}

/** Fuente citada como [n] en la respuesta. */
export interface Citation {
  n: number;
  title: string;
  /** site:<sección>, data:<herramienta> o una URL (GitHub). */
  source: string;
  kind: 'passage' | 'data' | 'github';
}

export interface FitRow {
  requirement: string;
  priority: 'must' | 'nice';
  verdict: 'meets' | 'partial' | 'gap';
  evidence: string;
  citations: number[];
}

export interface FitReport {
  role: string;
  summary: string;
  rows: FitRow[];
  strengths: string[];
  gaps: string[];
}

export type AssistantEvent =
  | { type: 'meta'; mode: AssistantMode; lang: Lang }
  | StepEvent
  | { type: 'delta'; text: string }
  | { type: 'citations'; items: Citation[] }
  | { type: 'fit'; report: FitReport }
  | { type: 'done'; cached?: boolean }
  | { type: 'error'; code: 'quota_exceeded' | 'unavailable' };

export type AssistantErrorCode = 'rate_limited' | 'quota_exceeded' | 'unavailable' | 'network' | 'bad_request';

export class AssistantError extends Error {
  constructor(readonly code: AssistantErrorCode) {
    super(code);
  }
}

/** Envía la conversación y devuelve los eventos NDJSON a medida que llegan. */
export async function* streamAnswer(
  messages: ChatTurn[],
  lang: Lang,
  mode: AssistantMode,
  signal: AbortSignal,
): AsyncGenerator<AssistantEvent> {
  let res: Response;
  try {
    res = await fetch(ASSISTANT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang, mode, messages }),
      signal,
    });
  } catch (e) {
    if (signal.aborted) throw e;
    throw new AssistantError('network');
  }

  if (!res.ok || !res.body) {
    let code: AssistantErrorCode = 'unavailable';
    try {
      const body = await res.json();
      if (['rate_limited', 'quota_exceeded', 'bad_request'].includes(body?.error)) code = body.error;
    } catch {
      /* cuerpo no JSON */
    }
    throw new AssistantError(code);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        yield JSON.parse(line) as AssistantEvent;
      } catch {
        /* línea corrupta: se ignora */
      }
    }
  }
}
