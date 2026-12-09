#!/usr/bin/env node
// Reporte semanal: preguntas que el asistente no pudo responder bien, agrupadas por
// similitud, más métricas de uso. Lo usa el workflow rag-gaps para abrir o actualizar
// un issue; también se puede correr a mano.
//
//   OPS_TOKEN=... node scripts/rag/gaps-report.mjs [--days=7] [--include-questions] > report.md
//
// Por defecto NO incluye el texto de las preguntas (lo escriben visitantes y el issue de un
// repo público es público): solo cantidades y los temas que el agente marcó como faltantes.
// Con --include-questions se listan las preguntas; usalo localmente o en un repo privado.
const BASE = process.env.RAG_FUNCTIONS_URL ?? 'https://thramlmboalxqiotmcbr.supabase.co/functions/v1';
const TOKEN = process.env.OPS_TOKEN;
const days = Number(process.argv.find((a) => a.startsWith('--days='))?.split('=')[1] ?? 7);
const includeQuestions = process.argv.includes('--include-questions');

if (!TOKEN) {
  console.error('Falta OPS_TOKEN (el mismo secret configurado en Supabase).');
  process.exit(1);
}

const res = await fetch(`${BASE}/rag-ops/report?days=${days}`, { headers: { 'x-ops-token': TOKEN } });
if (!res.ok) {
  console.error(`report falló (${res.status}): ${await res.text()}`);
  process.exit(1);
}
const { totals: t, gaps } = await res.json();
const s = (ms) => (ms == null ? '—' : `${(ms / 1000).toFixed(1)} s`);
// Las preguntas son texto de visitantes: se citan como código para que no se interpreten como Markdown.
const q = (text) => '`' + String(text).replace(/`/g, "'").replace(/\s+/g, ' ').slice(0, 160) + '`';

const lines = [
  `Últimos ${days} días: **${t.questions}** preguntas (${t.fit_analyses} análisis de puesto, ${t.cached} desde la caché).`,
  '',
  '| Métrica | Valor |',
  '|---|---|',
  `| Errores | ${t.errors} |`,
  `| Respuestas corregidas por la verificación | ${t.repaired} |`,
  `| Latencia p50 / p90 | ${s(t.latency_p50_ms)} / ${s(t.latency_p90_ms)} |`,
  `| Llamadas al modelo por pregunta | ${t.avg_llm_calls} |`,
  `| Herramientas usadas | ${Object.entries(t.tools).map(([k, v]) => `${k} ${v}`).join(' · ') || '—'} |`,
  '',
];

if (!gaps.length) {
  lines.push('Sin preguntas sin respuesta esta semana. 🎉');
} else {
  lines.push('### Preguntas sin buena respuesta', '');
  lines.push('Agrupadas por similitud. Si el dato existe, sumalo en `rag/knowledge/` o en el contenido del sitio y corré `npm run rag:sync`.', '');
  for (const [i, g] of gaps.entries()) {
    const missing = g.missing.length ? ` — falta: ${g.missing.map(q).join(', ')}` : '';
    if (includeQuestions) {
      lines.push(`- **${g.count}×** ${q(g.example)}${missing}`);
      for (const other of g.questions.slice(1, 4)) lines.push(`  - ${q(other)}`);
    } else {
      lines.push(`- Grupo ${i + 1}: **${g.count}** pregunta${g.count === 1 ? '' : 's'} (mejor coincidencia en el portfolio: ${g.top_score.toFixed(2)})${missing}`);
    }
  }
  if (!includeQuestions) {
    lines.push('', '_El texto de las preguntas no se publica acá. Para verlo: `OPS_TOKEN=... node scripts/rag/gaps-report.mjs --include-questions`._');
  }
}

console.log(lines.join('\n'));
