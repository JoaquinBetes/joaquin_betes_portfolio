// Verificación de la respuesta antes de mostrarla. Primero un control determinístico
// y barato: los términos "duros" (siglas, nombres técnicos, años) tienen que aparecer
// en la evidencia o en la conversación. Si alguno no aparece, una llamada corrige la
// respuesta quitando lo que no tiene respaldo, y se vuelve a controlar.
import { Llm } from '../_shared/llm.ts';
import { EvidenceRegistry } from './evidence.ts';
import type { Lang, Trace } from './types.ts';

/** Términos que nunca hace falta respaldar. */
const ALLOW = new Set(['joaquin', 'betes', 'linkedin', 'github', 'email', 'ok', 'ia', 'ai', 'it', 'cv', 'faq', 'rag', 'llm', 'llms', 'api', 'apis']);

const norm = (v: string) =>
  v
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');

/**
 * Candidatos a verificar: siglas (EFISAT, UTN), nombres con mayúsculas internas o
 * símbolos (FastAPI, C#, .NET, Next.js), palabras con dígitos (n8n) y años.
 */
export function hardTerms(text: string): string[] {
  const clean = text.replace(/\[\d+\]/g, ' ').replace(/https?:\/\/\S+|[\w.+-]+@[\w-]+\.[\w.-]+/g, ' ');
  const tokens = clean.match(/[.#]?[\p{L}\p{N}][\p{L}\p{N}#+.\-]*/gu) ?? [];
  const out = new Set<string>();
  for (const raw of tokens) {
    const t = raw.replace(/[.\-]+$/, '');
    if (t.length < 2) continue;
    const isYear = /^(19|20)\d{2}$/.test(t);
    const hasDigit = /\d/.test(t) && /\p{L}/u.test(t);
    const acronym = /^[A-Z]{2,}$/.test(t);
    const innerCaps = /^\p{L}+$/u.test(t) && /\p{Ll}\p{Lu}/u.test(t);
    const symbol = /[#+]|^\.|\.\p{L}/u.test(t);
    if (isYear || hasDigit || acronym || innerCaps || symbol) out.add(t);
  }
  return [...out].filter((t) => !ALLOW.has(norm(t)));
}

export function unsupported(text: string, corpus: string): string[] {
  const haystack = norm(corpus);
  return hardTerms(text).filter((t) => !haystack.includes(norm(t)));
}

export interface Grounding {
  checked: boolean;
  unsupported: string[];
  repaired: boolean;
  remaining: string[];
}

export async function verify(
  llm: Llm,
  answer: string,
  evidence: EvidenceRegistry,
  conversation: string,
  lang: Lang,
  trace: Trace,
): Promise<{ text: string; grounding: Grounding }> {
  return trace.step('verify', undefined, async () => {
    const corpus = `${evidence.corpus()}\n${conversation}`;
    const missing = unsupported(answer, corpus);
    if (!missing.length) return { text: answer, grounding: { checked: true, unsupported: [], repaired: false, remaining: [] } };

    try {
      const res = await llm.generate({
        system:
          'You fix answers so every claim is supported by the EVIDENCE. Remove or correct every statement that relies on the ' +
          'listed unsupported terms (they do not appear in the evidence). Keep the rest of the answer, its tone, its length and ' +
          `its [n] citations. Reply only with the corrected answer, in ${lang === 'es' ? 'Spanish' : 'English'}.`,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `UNSUPPORTED TERMS: ${missing.join(', ')}\n\nANSWER:\n${answer}\n\nEVIDENCE:\n${evidence.render(1200)}`,
              },
            ],
          },
        ],
        temperature: 0,
        maxOutputTokens: 900,
        timeoutMs: 15_000,
      });
      const fixed = res.text || answer;
      const remaining = unsupported(fixed, corpus);
      trace.flags.push('repaired');
      return { text: fixed, grounding: { checked: true, unsupported: missing, repaired: true, remaining } };
    } catch (e) {
      console.warn('repair failed', String(e));
      return { text: answer, grounding: { checked: true, unsupported: missing, repaired: false, remaining: missing } };
    }
  });
}
