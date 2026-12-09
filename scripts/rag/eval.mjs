#!/usr/bin/env node
// Evaluación del asistente contra el set de referencia (rag/evals/golden.json).
//
//   OPS_TOKEN=... node scripts/rag/eval.mjs [--only=id1,id2] [--no-judge] [--min-pass=0.8] [--min-faithfulness=0.75]
//
// Por cada caso llama a rag-agent en modo evaluación (x-ops-token: sin caché ni límites,
// y con un evento `debug` con la evidencia) y mide:
//   - herramientas esperadas, recuperación (¿trajo el fragmento correcto?),
//   - menciones obligatorias y prohibidas, validez de las citas [n],
//   - análisis de puesto (filas y veredictos),
//   - con un modelo como juez (rag-ops/judge): fidelidad a la evidencia, relevancia y corrección.
// Escribe un resumen en Markdown (también en GITHUB_STEP_SUMMARY) y sale con 1 si no
// alcanza los umbrales, para que CI marque la regresión.
import { appendFileSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const BASE = process.env.RAG_FUNCTIONS_URL ?? 'https://thramlmboalxqiotmcbr.supabase.co/functions/v1';
const TOKEN = process.env.OPS_TOKEN;

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? true];
  }),
);
const MIN_PASS = Number(args['min-pass'] ?? 0.8);
const MIN_FAITHFULNESS = Number(args['min-faithfulness'] ?? 0.75);
const DELAY_MS = Number(args.delay ?? 6000);
const JUDGE = !args['no-judge'];
const ONLY = typeof args.only === 'string' ? new Set(args.only.split(',')) : null;

if (!TOKEN) {
  console.error('Falta OPS_TOKEN (el mismo secret configurado en Supabase).');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rx = (pattern) => new RegExp(pattern, 'i');

async function ask(c) {
  const messages = [...(c.history ?? []), { role: 'user', content: c.question }];
  const started = Date.now();
  const res = await fetch(`${BASE}/rag-agent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-ops-token': TOKEN },
    body: JSON.stringify({ lang: c.lang, mode: c.mode ?? 'chat', messages }),
  });
  if (!res.ok) return { error: `http ${res.status}: ${(await res.text()).slice(0, 200)}`, ms: Date.now() - started };
  const events = (await res.text())
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));
  return {
    ms: Date.now() - started,
    answer: events.filter((e) => e.type === 'delta').map((e) => e.text).join(''),
    steps: events.filter((e) => e.type === 'step' && e.status === 'done').map((e) => e.tool),
    citations: events.find((e) => e.type === 'citations')?.items ?? [],
    fit: events.find((e) => e.type === 'fit')?.report,
    debug: events.find((e) => e.type === 'debug')?.data ?? {},
    error: events.find((e) => e.type === 'error')?.code,
  };
}

async function judge(c, r) {
  const res = await fetch(`${BASE}/rag-ops/judge`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-ops-token': TOKEN },
    body: JSON.stringify({ question: c.question, answer: r.answer, evidence: r.debug.evidence ?? [], reference: c.reference }),
  });
  if (!res.ok) return null;
  return res.json();
}

function check(c, r) {
  const failures = [];
  const expect = c.expect ?? {};
  if (r.error) return { failures: [`error: ${r.error}`], recall: expect.sources ? 0 : null };
  if (!r.answer && !r.fit) failures.push('sin respuesta');

  const tools = new Set([...(r.debug.tools ?? []), ...r.steps]);
  for (const t of expect.tools ?? []) if (!tools.has(t)) failures.push(`no usó ${t}`);
  if (expect.no_tools && [...tools].some((t) => t !== 'understand')) failures.push(`usó herramientas: ${[...tools].join(', ')}`);

  let recall = null;
  if (expect.sources) {
    const retrieved = new Set(r.debug.retrieved ?? []);
    recall = expect.sources.some((s) => retrieved.has(s)) ? 1 : 0;
    if (!recall) failures.push(`no recuperó ${expect.sources.join(' | ')}`);
  }

  for (const m of expect.mentions ?? []) if (!rx(m).test(r.answer)) failures.push(`falta /${m}/`);
  for (const m of expect.must_not ?? []) if (rx(m).test(r.answer)) failures.push(`contiene /${m}/`);

  const cited = [...r.answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
  if (cited.some((n) => n < 1 || n > r.citations.length)) failures.push('cita inexistente');
  if (expect.cited && !r.citations.length) failures.push('sin citas');

  if (expect.fit) {
    const rows = r.fit?.rows ?? [];
    if (rows.length < (expect.fit.min_rows ?? 1)) failures.push(`fit: ${rows.length} filas`);
    for (const [term, allowed] of Object.entries(expect.fit.verdicts ?? {})) {
      const row = rows.find((x) => rx(term).test(x.requirement));
      const ok = [allowed].flat();
      if (!row) failures.push(`fit: sin fila para ${term}`);
      else if (!ok.includes(row.verdict)) failures.push(`fit: ${term} = ${row.verdict}`);
    }
  }
  return { failures, recall };
}

const golden = JSON.parse(readFileSync(resolve(ROOT, 'rag/evals/golden.json'), 'utf8'));
const cases = golden.cases.filter((c) => !ONLY || ONLY.has(c.id));
const results = [];

for (const [i, c] of cases.entries()) {
  if (i) await sleep(DELAY_MS);
  let r;
  try {
    r = await ask(c);
  } catch (e) {
    r = { error: String(e), ms: 0, answer: '', steps: [], citations: [], debug: {} };
  }
  const { failures, recall } = check(c, r);
  let scores = null;
  const judgeable = JUDGE && !r.error && r.answer && !['guardrail', 'fit'].includes(c.category);
  if (judgeable) {
    await sleep(1500);
    scores = await judge(c, r).catch(() => null);
  }
  results.push({ c, r, failures, recall, scores });
  const mark = failures.length ? '✗' : '✓';
  console.log(`${mark} ${c.id} (${(r.ms / 1000).toFixed(1)}s)${failures.length ? ' — ' + failures.join('; ') : ''}`);
  if (scores) console.log(`    juez: fidelidad ${scores.faithfulness} · relevancia ${scores.relevance} · corrección ${scores.correctness}`);
}

// ------------------------------------------------------------------
// Resumen
// ------------------------------------------------------------------
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const fmt = (v, d = 2) => (v === null || v === undefined ? '—' : Number(v).toFixed(d));
const passed = results.filter((x) => !x.failures.length).length;
const passRate = results.length ? passed / results.length : 0;
const recall = avg(results.map((x) => x.recall).filter((v) => v !== null));
const judged = results.filter((x) => x.scores && typeof x.scores.faithfulness === 'number');
const faithfulness = avg(judged.map((x) => x.scores.faithfulness));
const relevance = avg(judged.map((x) => x.scores.relevance));
const correctness = avg(judged.map((x) => x.scores.correctness));
const latency = avg(results.map((x) => x.r.ms).filter(Boolean));
const calls = avg(results.map((x) => x.r.debug?.llm_calls).filter((v) => typeof v === 'number'));

const ok = passRate >= MIN_PASS && (faithfulness === null || faithfulness >= MIN_FAITHFULNESS);
const md = [
  `## Evaluación del asistente ${ok ? '✅' : '❌'}`,
  '',
  '| Métrica | Valor | Umbral |',
  '|---|---|---|',
  `| Casos aprobados | ${passed}/${results.length} (${fmt(passRate * 100, 0)}%) | ${fmt(MIN_PASS * 100, 0)}% |`,
  `| Recuperación (fragmento esperado en el top) | ${fmt(recall)} | — |`,
  `| Fidelidad a la evidencia (juez) | ${fmt(faithfulness)} | ${fmt(MIN_FAITHFULNESS)} |`,
  `| Relevancia (juez) | ${fmt(relevance)} | — |`,
  `| Corrección vs. referencia (juez) | ${fmt(correctness)} | — |`,
  `| Latencia media | ${fmt(latency / 1000, 1)} s | — |`,
  `| Llamadas al modelo por respuesta | ${fmt(calls, 1)} | — |`,
  '',
  '| Caso | Categoría | Resultado | Fidelidad | Detalle |',
  '|---|---|---|---|---|',
  ...results.map(
    (x) =>
      `| ${x.c.id} | ${x.c.category} | ${x.failures.length ? '✗' : '✓'} | ${fmt(x.scores?.faithfulness)} | ${
        x.failures.join('; ').replace(/\|/g, '\\|') || (x.scores?.unsupported_claims?.length ? 'sin respaldo: ' + x.scores.unsupported_claims.join('; ').replace(/\|/g, '\\|') : '')
      } |`,
  ),
].join('\n');

console.log('\n' + md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
process.exit(ok ? 0 : 1);
