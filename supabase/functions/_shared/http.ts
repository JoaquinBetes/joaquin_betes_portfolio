// Utilidades HTTP compartidas por las Edge Functions del asistente.

const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ?? 'https://joaquinbetes.github.io')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
// Desarrollo local en cualquier puerto (ng serve).
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

export const isAllowedOrigin = (origin: string) => ALLOWED_ORIGINS.includes(origin) || LOCAL_ORIGIN.test(origin);

export function corsHeaders(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, authorization, apikey, x-client-info',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

export async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Compara en tiempo constante (sobre los hashes, así el largo tampoco filtra información). */
export async function safeEqual(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < ha.length; i++) diff |= ha.charCodeAt(i) ^ hb.charCodeAt(i);
  return diff === 0;
}

/**
 * Token de operaciones (sync, evaluaciones, reportes). Se manda en `x-ops-token`
 * y vive como secret `OPS_TOKEN` en Supabase y en GitHub Actions.
 */
export async function hasOpsToken(req: Request): Promise<boolean> {
  const expected = Deno.env.get('OPS_TOKEN') ?? '';
  const given = req.headers.get('x-ops-token') ?? '';
  if (expected.length < 24 || !given) return false;
  return safeEqual(given, expected);
}

export const clientIp = (req: Request) =>
  (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
