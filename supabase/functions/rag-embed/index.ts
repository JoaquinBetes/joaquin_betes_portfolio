// rag-embed: genera los embeddings pendientes de rag_documents.
//
// Es idempotente y no recibe contenido: solo procesa filas con embedding nulo
// (las que dejó rag_sync al agregar o cambiar un fragmento). Por eso puede ser
// pública; además sirve de "keep-alive" (cada llamada consulta la base).
import { createClient } from 'npm:@supabase/supabase-js@2';

const EMBED_MODEL = Deno.env.get('GEMINI_EMBED_MODEL') ?? 'gemini-embedding-001';
const DIMS = 768;
const BATCH = 50;

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

async function embedDocuments(docs: { title: string; content: string }[]): Promise<number[][]> {
  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) throw new Error('GEMINI_API_KEY no está configurada');
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${EMBED_MODEL}:batchEmbedContents`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        requests: docs.map((d) => ({
          model: `models/${EMBED_MODEL}`,
          content: { parts: [{ text: d.content }] },
          taskType: 'RETRIEVAL_DOCUMENT',
          title: d.title,
          outputDimensionality: DIMS,
        })),
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini embeddings ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  return data.embeddings.map((e: { values: number[] }) => e.values);
}

Deno.serve(async (req) => {
  if (req.method !== 'POST' && req.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);

  // Límite global suave: evita que se use para gastar invocaciones.
  const { data: allowed, error: rlError } = await supabase.rpc('rag_hit', {
    p_key: 'embed',
    p_window_seconds: 60,
    p_limit: 10,
  });
  if (rlError) return json({ error: 'db_error', detail: rlError.message }, 500);
  if (!allowed) return json({ error: 'rate_limited' }, 429);

  const { data: pending, error } = await supabase
    .from('rag_documents')
    .select('id, title, content')
    .is('embedding', null)
    .order('id')
    .limit(BATCH);
  if (error) return json({ error: 'db_error', detail: error.message }, 500);
  if (!pending?.length) return json({ embedded: 0, remaining: 0 });

  try {
    const vectors = await embedDocuments(pending);
    for (let i = 0; i < pending.length; i++) {
      const { error: upError } = await supabase
        .from('rag_documents')
        .update({ embedding: `[${vectors[i].join(',')}]` })
        .eq('id', pending[i].id);
      if (upError) throw new Error(upError.message);
    }
  } catch (e) {
    console.error(e);
    return json({ error: 'embed_failed', detail: String(e).slice(0, 300) }, 502);
  }

  const { count } = await supabase
    .from('rag_documents')
    .select('id', { count: 'exact', head: true })
    .is('embedding', null);
  return json({ embedded: pending.length, remaining: count ?? 0 });
});
