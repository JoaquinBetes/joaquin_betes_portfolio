#!/usr/bin/env node
// Sincroniza la base de conocimiento con Supabase a través de rag-ops /sync:
// fragmentos (rag/documents.json) y datos estructurados (rag/structured.json).
// La función hace el upsert, borra lo que ya no existe y genera los embeddings
// pendientes; solo se re-embebe lo que cambió (content_hash).
//
//   npm run rag:build   # regenera los JSON desde el código del sitio
//   OPS_TOKEN=... npm run rag:sync
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const BASE = process.env.RAG_FUNCTIONS_URL ?? 'https://thramlmboalxqiotmcbr.supabase.co/functions/v1';
const TOKEN = process.env.OPS_TOKEN;

if (!TOKEN) {
  console.error('Falta OPS_TOKEN (el mismo secret configurado en Supabase).');
  process.exit(1);
}

const documents = JSON.parse(readFileSync(resolve(ROOT, 'rag/documents.json'), 'utf8'));
const structured = JSON.parse(readFileSync(resolve(ROOT, 'rag/structured.json'), 'utf8'));

const res = await fetch(`${BASE}/rag-ops/sync`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-ops-token': TOKEN },
  body: JSON.stringify({ documents, structured }),
});
const body = await res.text();
if (!res.ok) {
  console.error(`sync falló (${res.status}): ${body}`);
  process.exit(1);
}
const result = JSON.parse(body);
console.log(JSON.stringify(result, null, 2));
if (result.embeddings?.remaining) {
  console.warn(`Quedaron ${result.embeddings.remaining} embeddings pendientes: corré el sync de nuevo o esperá al keep-alive.`);
}
