// rag-embed: genera los embeddings pendientes de rag_documents.
//
// Es idempotente y no recibe contenido: solo procesa filas con embedding nulo
// (las que dejó rag_sync al agregar o cambiar un fragmento). Por eso puede ser
// pública; además sirve de "keep-alive" (cada llamada consulta la base).
// La sincronización completa desde CI usa rag-ops /sync, que comparte esta lógica.
import { rpc } from '../_shared/db.ts';
import { json } from '../_shared/http.ts';
import { embedPending } from '../_shared/knowledge.ts';
import { Llm, requireApiKey } from '../_shared/llm.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST' && req.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);

  try {
    // Límite global suave: evita que se use para gastar invocaciones.
    const allowed = await rpc<boolean>('rag_hit', { p_key: 'embed', p_window_seconds: 60, p_limit: 10 });
    if (!allowed) return json({ error: 'rate_limited' }, 429);
    return json(await embedPending(new Llm(requireApiKey()), 1));
  } catch (e) {
    console.error(e);
    return json({ error: 'embed_failed', detail: String(e).slice(0, 300) }, 502);
  }
});
