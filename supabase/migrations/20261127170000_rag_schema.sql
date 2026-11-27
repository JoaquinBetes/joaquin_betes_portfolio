-- RAG del portfolio: documentos con embeddings, búsqueda por similitud,
-- rate limiting y registro anónimo de preguntas.
-- Todo queda cerrado con RLS y sin policies: solo las Edge Functions
-- (service_role) pueden leer o escribir.

create extension if not exists vector with schema extensions;

-- ------------------------------------------------------------------
-- Documentos (fragmentos de conocimiento)
-- ------------------------------------------------------------------
create table public.rag_documents (
  id           text primary key,
  lang         text not null check (lang in ('es', 'en')),
  source       text not null,
  title        text not null,
  content      text not null,
  content_hash text not null,
  embedding    extensions.vector(768),
  updated_at   timestamptz not null default now()
);
alter table public.rag_documents enable row level security;

-- Búsqueda por similitud coseno dentro de un idioma.
create function public.match_rag_documents(
  query_embedding extensions.vector(768),
  match_lang text,
  match_count int default 6
)
returns table (id text, title text, content text, source text, similarity float)
language sql
stable
set search_path = ''
as $$
  select d.id, d.title, d.content, d.source,
         1 - (d.embedding operator(extensions.<=>) query_embedding) as similarity
  from public.rag_documents d
  where d.lang = match_lang
    and d.embedding is not null
  order by d.embedding operator(extensions.<=>) query_embedding
  limit least(greatest(match_count, 1), 12);
$$;

-- Sincroniza el set completo de documentos: inserta, actualiza (y anula el
-- embedding si cambió el contenido) y borra los que ya no existen.
create function public.rag_sync(docs jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  upserted int;
  removed int;
begin
  insert into public.rag_documents as d (id, lang, source, title, content, content_hash, embedding, updated_at)
  select x.id, x.lang, x.source, x.title, x.content, x.content_hash, null, now()
  from jsonb_to_recordset(docs) as x(id text, lang text, source text, title text, content text, content_hash text)
  on conflict (id) do update
    set lang = excluded.lang,
        source = excluded.source,
        title = excluded.title,
        content = excluded.content,
        content_hash = excluded.content_hash,
        embedding = case when d.content_hash = excluded.content_hash then d.embedding else null end,
        updated_at = case when d.content_hash = excluded.content_hash then d.updated_at else now() end;
  get diagnostics upserted = row_count;

  delete from public.rag_documents
  where id not in (select x.id from jsonb_to_recordset(docs) as x(id text));
  get diagnostics removed = row_count;

  return jsonb_build_object(
    'upserted', upserted,
    'removed', removed,
    'pending_embeddings', (select count(*) from public.rag_documents where embedding is null)
  );
end;
$$;

-- ------------------------------------------------------------------
-- Rate limiting por ventana fija
-- ------------------------------------------------------------------
create table public.rag_rate_limits (
  key          text not null,
  window_start timestamptz not null,
  hits         int not null default 0,
  primary key (key, window_start)
);
alter table public.rag_rate_limits enable row level security;

-- Suma un hit y devuelve true si sigue dentro del límite.
create function public.rag_hit(p_key text, p_window_seconds int, p_limit int)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  n int;
begin
  insert into public.rag_rate_limits (key, window_start, hits)
  values (p_key, w, 1)
  on conflict (key, window_start) do update set hits = public.rag_rate_limits.hits + 1
  returning hits into n;

  delete from public.rag_rate_limits where window_start < now() - interval '2 days';

  return n <= p_limit;
end;
$$;

-- ------------------------------------------------------------------
-- Registro anónimo de preguntas (sin IP ni identificadores)
-- ------------------------------------------------------------------
create table public.rag_questions (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  lang       text not null,
  question   text not null,
  top_score  float
);
alter table public.rag_questions enable row level security;

-- ------------------------------------------------------------------
-- Permisos: nada para anon/authenticated, solo service_role.
-- ------------------------------------------------------------------
revoke all on public.rag_documents, public.rag_rate_limits, public.rag_questions from anon, authenticated;
revoke execute on function public.match_rag_documents(extensions.vector, text, int) from public, anon, authenticated;
revoke execute on function public.rag_sync(jsonb) from public, anon, authenticated;
revoke execute on function public.rag_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.match_rag_documents(extensions.vector, text, int) to service_role;
grant execute on function public.rag_sync(jsonb) to service_role;
grant execute on function public.rag_hit(text, int, int) to service_role;
