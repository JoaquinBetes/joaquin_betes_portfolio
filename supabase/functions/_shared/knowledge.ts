// Embeddings de la base de conocimiento: lo usan rag-embed (keep-alive público)
// y rag-ops (sincronización desde CI). Un solo lugar define qué texto se indexa.
import { db, toVector } from './db.ts';
import { Llm } from './llm.ts';

const BATCH = 50;

/** El título y el contexto del fragmento se indexan junto al contenido (contextual retrieval). */
export const embeddingText = (doc: { title: string; context?: string | null; content: string }) =>
  [doc.title, doc.context, '', doc.content].filter((v) => v !== null && v !== undefined).join('\n');

/** Genera embeddings para los fragmentos que quedaron pendientes. Devuelve cuántos hizo y cuántos faltan. */
export async function embedPending(llm: Llm, maxBatches = 1): Promise<{ embedded: number; remaining: number }> {
  let embedded = 0;
  for (let i = 0; i < maxBatches; i++) {
    const { data: pending, error } = await db
      .from('rag_documents')
      .select('id, title, context, content')
      .is('embedding', null)
      .order('id')
      .limit(BATCH);
    if (error) throw new Error(`pending: ${error.message}`);
    if (!pending?.length) break;

    const vectors = await llm.embedMany(
      pending.map((d) => ({ text: embeddingText(d), title: d.title })),
      'RETRIEVAL_DOCUMENT',
    );
    for (let j = 0; j < pending.length; j++) {
      const { error: upError } = await db
        .from('rag_documents')
        .update({ embedding: toVector(vectors[j]) })
        .eq('id', pending[j].id);
      if (upError) throw new Error(`update ${pending[j].id}: ${upError.message}`);
    }
    embedded += pending.length;
  }
  const { count } = await db.from('rag_documents').select('id', { count: 'exact', head: true }).is('embedding', null);
  return { embedded, remaining: count ?? 0 };
}
