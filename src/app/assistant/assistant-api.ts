import { Lang } from '../interfaces/i18n';

/**
 * Endpoint público de la Edge Function `rag-chat` (Supabase).
 * No es un secreto: la función valida el origen y aplica rate limiting,
 * y la API key del LLM vive solo del lado del servidor.
 */
export const ASSISTANT_URL = 'https://thramlmboalxqiotmcbr.supabase.co/functions/v1/rag-chat';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface SourceRef {
  id: string;
  title: string;
  source: string;
}

export type AssistantEvent =
  | { type: 'sources'; items: SourceRef[] }
  | { type: 'delta'; text: string }
  | { type: 'done' }
  | { type: 'error'; code: string };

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
  signal: AbortSignal,
): AsyncGenerator<AssistantEvent> {
  let res: Response;
  try {
    res = await fetch(ASSISTANT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang, messages }),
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
