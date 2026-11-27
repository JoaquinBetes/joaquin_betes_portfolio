# Asistente RAG del portfolio

Sección "Preguntale a mi IA": un chat que responde sobre Joaquín usando solo la
información de este sitio (y de `rag/knowledge/`). Funciona 100 % en planes gratuitos.

## Arquitectura

```
GitHub Pages (Angular)  ──POST──▶  Supabase Edge Function `rag-chat`
                                     1. CORS + validación + rate limit (por IP y global)
                                     2. Detecta el idioma de la pregunta
                                     3. Embedding de la pregunta (Gemini, 768 dims)
                                     4. Búsqueda coseno en pgvector (`match_rag_documents`)
                                     5. Gemini Flash-Lite (fallback Flash) con el contexto
                                     6. Respuesta en streaming (NDJSON)
```

| Pieza | Dónde |
| --- | --- |
| Esquema (tablas, funciones SQL, permisos) | `supabase/migrations/` |
| Función de chat | `supabase/functions/rag-chat/index.ts` |
| Función de embeddings / keep-alive | `supabase/functions/rag-embed/index.ts` |
| Generador de la base de conocimiento | `scripts/rag/build-knowledge.mjs` |
| Conocimiento extra (entrevista, etc.) | `rag/knowledge/*.es.md` / `*.en.md` |
| Componente Angular | `src/app/assistant/` |
| Keep-alive (evita la pausa de Supabase) | `.github/workflows/supabase-keepalive.yml` |

Proyecto Supabase: `portfolio-rag` (`thramlmboalxqiotmcbr`).

### Secrets en Supabase (Edge Functions → Secrets)

| Nombre | Obligatorio | Uso |
| --- | --- | --- |
| `GEMINI_API_KEY` | sí | embeddings y chat |
| `GEMINI_CHAT_MODELS` | no | lista de modelos en orden de preferencia (default `gemini-flash-lite-latest,gemini-flash-latest`) |
| `GEMINI_EMBED_MODEL` | no | default `gemini-embedding-001` |
| `ALLOWED_ORIGINS` | no | orígenes permitidos (default `https://joaquinbetes.github.io`; `localhost` siempre se permite) |
| `RATE_SALT` | no | sal para el hash de IPs del rate limit |

## Actualizar lo que sabe el asistente

1. Editá los datos del sitio (`portfolio.service.ts`, `ui.ts`) o agregá Markdown en `rag/knowledge/`.
2. `npm run rag:build` → regenera `rag/documents.json` y `rag/.sync.sql`.
3. Ejecutá `rag/.sync.sql` en Supabase (SQL Editor, o pedíselo a Claude con el conector).
   Solo los fragmentos nuevos o modificados quedan con el embedding pendiente.
4. Generá los embeddings pendientes:

   ```bash
   curl -X POST https://thramlmboalxqiotmcbr.supabase.co/functions/v1/rag-embed
   ```

## Ver qué pregunta la gente

Las preguntas se guardan sin IP en `rag_questions` (SQL Editor):

```sql
select created_at, lang, question, round(top_score::numeric, 2) as score
from rag_questions order by created_at desc limit 50;
```

Un `score` bajo (< 0.5) suele indicar que falta información: buen material para `rag/knowledge/`.

## Límites

- Rate limit: 20 preguntas/hora y 60/día por IP, 600/día en total.
- Free tier de Gemini: si se agota la cuota, el chat lo avisa y sugiere escribir por email.
- Supabase Free pausa el proyecto tras ~7 días sin actividad: el workflow de keep-alive lo evita
  (GitHub desactiva los workflows programados si el repo pasa 60 días sin commits).
