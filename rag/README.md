# Asistente del portfolio (RAG + agente)

Sección "Preguntale a mi IA": un asistente que responde sobre Joaquín usando solo la
información de este sitio (y de `rag/knowledge/`), con citas a sus fuentes, y que además
analiza si encaja con un puesto. Funciona 100 % en planes gratuitos (Supabase Free + Gemini).

## Arquitectura

```
GitHub Pages (Angular)  ──POST──▶  Edge Function `rag-agent`  (NDJSON en streaming)
                                     │ origen, validación, límites por IP y globales
                                     ▼
                                   understand ─ 1 llamada liviana: reescribe la pregunta para que
                                     │          se entienda sola, idioma e intención
          saludo / fuera de tema ◀───┤
                                     ├─ puesto ─▶ extract_requirements → gather_evidence
                                     │            (búsqueda por requisito + datos por tecnología)
                                     │            → assess_fit (salida JSON) → tabla
                                     ▼
                                   caché semántica (primeras preguntas, coseno ≥ 0.95,
                                     │ se invalida cuando cambia la base de conocimiento)
                                     ▼
                                   agente con herramientas (hasta 3 rondas)
                                     ├ search_portfolio  → búsqueda híbrida + rerank
                                     ├ technology_usage  → SQL: meses por tecnología
                                     ├ list_projects     → SQL: proyectos filtrados
                                     ├ career_timeline   → SQL: trayectoria y duraciones
                                     ├ github_activity   → API pública de GitHub (caché 6 h)
                                     └ report_missing_info → marca la pregunta como "sin respuesta"
                                     ▼
                                   verify: los términos "duros" (siglas, nombres técnicos,
                                     │ años) tienen que estar en la evidencia; si no, se corrige
                                     ▼
                                   respuesta con citas [n] renumeradas + lista de fuentes
                                   + telemetría anónima en `rag_questions`
```

### Recuperación

- **Fragmentos con contexto**: cada fragmento se indexa con su título y una línea de contexto
  ("Experiencia laboral en EFISAT, abr 2025 – oct 2026…"), así un fragmento suelto no pierde
  a qué se refiere (*contextual retrieval*).
- **Búsqueda híbrida** (`rag_hybrid_search`): top 30 por similitud (pgvector, coseno) y top 30
  por palabras clave (`tsvector`, español/inglés, sin acentos), fusionados con *Reciprocal Rank
  Fusion* (k = 50).
- **Rerank**: el modelo liviano ordena los 12 mejores candidatos por utilidad real y se quedan 4
  (`RAG_RERANK=off` lo desactiva y queda el orden de la fusión).

### Datos estructurados

`build-knowledge.mjs` también genera `rag/structured.json` (experiencias con fechas, proyectos,
cursos, formación y tecnologías con alias). Se guarda en tablas (`rag_experiences`,
`rag_projects`, …) y las funciones SQL responden lo que un LLM calcula mal: meses por
tecnología (`range_agg` une períodos superpuestos), listas y cuentas exactas, trayectoria.

### Eventos del stream

`meta` (modo e idioma) · `step` (inicio/fin de cada paso, con duración: la interfaz los muestra
en vivo) · `delta` (texto) · `citations` · `fit` (tabla del análisis de puesto) · `done` ·
`error`, y `debug` (evidencia y herramientas) solo en evaluaciones.

## Piezas

| Pieza | Dónde |
| --- | --- |
| Esquema (tablas, funciones SQL, permisos) | `supabase/migrations/` |
| Agente (chat y análisis de puesto) | `supabase/functions/rag-agent/` |
| Operaciones: sync, juez, reporte | `supabase/functions/rag-ops/index.ts` |
| Embeddings pendientes / keep-alive | `supabase/functions/rag-embed/index.ts` |
| Código compartido (LLM, base, HTTP) | `supabase/functions/_shared/` |
| Generador de la base de conocimiento | `scripts/rag/build-knowledge.mjs` |
| Sincronización / evaluación / reporte | `scripts/rag/sync.mjs`, `eval.mjs`, `gaps-report.mjs` |
| Set de evaluación | `rag/evals/golden.json` |
| Conocimiento extra (entrevista, etc.) | `rag/knowledge/*.es.md` / `*.en.md` |
| Componente Angular | `src/app/assistant/` |
| CI: sync + evaluación | `.github/workflows/rag-knowledge.yml` |
| Reporte semanal de preguntas sin respuesta | `.github/workflows/rag-gaps.yml` |
| Keep-alive (evita la pausa de Supabase) | `.github/workflows/supabase-keepalive.yml` |

Proyecto Supabase: `portfolio-rag` (`thramlmboalxqiotmcbr`). Las funciones se despliegan con
`verify_jwt = false`: `rag-agent` valida el origen y aplica límites; `rag-ops` exige `OPS_TOKEN`.

### Secrets

En Supabase (Edge Functions → Secrets):

| Nombre | Obligatorio | Uso |
| --- | --- | --- |
| `GEMINI_API_KEY` | sí | embeddings y modelo |
| `OPS_TOKEN` | para CI | token largo (≥ 24 caracteres) para `rag-ops` y el modo evaluación |
| `GEMINI_CHAT_MODELS` | no | modelos en orden de preferencia (default `gemini-flash-lite-latest,gemini-flash-latest`) |
| `GEMINI_EMBED_MODEL` | no | default `gemini-embedding-001` |
| `ALLOWED_ORIGINS` | no | orígenes permitidos (default `https://joaquinbetes.github.io`; `localhost` siempre se permite) |
| `RATE_SALT` | no | sal para el hash de IPs de los límites |
| `RAG_RERANK` | no | `llm` (default) u `off` |
| `GITHUB_USER` | no | usuario para `github_activity` (default `JoaquinBetes`) |
| `CONTACT_EMAIL` | no | email que el asistente sugiere cuando no tiene un dato (si no está, remite a la sección de contacto) |

En GitHub (Settings → Secrets and variables → Actions): el secret `OPS_TOKEN` con **el mismo
valor**. La API key del modelo nunca sale de Supabase.

## Actualizar lo que sabe el asistente

Automático: al hacer push a `main` con cambios en el contenido del sitio, `rag/knowledge/`,
`rag/evals/` o `scripts/rag/`, el workflow **RAG knowledge** regenera, sincroniza y evalúa.

A mano:

```bash
npm run rag:build              # regenera rag/documents.json y rag/structured.json
OPS_TOKEN=... npm run rag:sync # upsert + borrado de lo que ya no existe + embeddings de lo que cambió
```

Al cambiar la base, la caché de respuestas se invalida sola (cambia `rag_kb_version()`).

## Calidad

```bash
OPS_TOKEN=... npm run rag:eval                         # todo el set, con juez
OPS_TOKEN=... npm run rag:eval -- --only=fit-ai-engineer --no-judge
```

Por caso mide herramientas usadas, si recuperó el fragmento esperado, menciones obligatorias
y prohibidas, validez de las citas y, con un modelo como juez (`rag-ops/judge`), fidelidad a la
evidencia, relevancia y corrección contra la respuesta de referencia. Falla (exit 1) si aprueba
menos del 80 % de los casos o la fidelidad media baja de 0.75 (`--min-pass`, `--min-faithfulness`).
Los casos de evaluación no usan caché ni cuentan para los límites, y quedan marcados `is_eval`.

## Preguntas sin buena respuesta

Cada lunes el workflow **RAG unanswered questions** abre (o comenta) un issue `rag-gaps` con
métricas de uso y los grupos de preguntas que no tuvieron buena respuesta: el agente marcó un
dato faltante, hubo un error, o la búsqueda trajo poco. Por privacidad el issue no incluye el
texto de las preguntas; para verlas:

```bash
OPS_TOKEN=... npm run rag:gaps
```

O en el SQL Editor:

```sql
select created_at, mode, question, round(top_score::numeric, 2) as score, tools, flags, latency_ms
from rag_questions where not is_eval order by created_at desc limit 50;
```

## Límites

- Chat: 20 preguntas/hora y 60/día por IP, 300/día en total. Análisis de puesto: 5/hora por IP y
  60/día en total (consume ~3 llamadas al modelo).
- Free tier de Gemini: si se agota la cuota, el chat lo avisa y sugiere escribir por email.
- Supabase Free pausa el proyecto tras ~7 días sin actividad: el workflow de keep-alive lo evita
  (GitHub desactiva los workflows programados si el repo pasa 60 días sin commits).
