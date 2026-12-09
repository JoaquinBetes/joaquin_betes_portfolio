-- Agente del portfolio: búsqueda híbrida, datos estructurados para herramientas,
-- caché semántica, telemetría y caché de datos externos.
-- Igual que el esquema base: RLS activo y sin policies; solo service_role accede.

create extension if not exists unaccent with schema extensions;

-- ------------------------------------------------------------------
-- Utilidades de texto
-- ------------------------------------------------------------------
-- Minúsculas y sin acentos: "Joaquín" y "joaquin" deben coincidir.
create or replace function public.rag_normalize(t text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(t, '')));
$$;

create or replace function public.rag_ts_config(lang text)
returns regconfig
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case lang when 'es' then 'pg_catalog.spanish'::regconfig else 'pg_catalog.english'::regconfig end;
$$;

-- Consulta de texto en modo OR: una pregunta en lenguaje natural casi nunca
-- tiene todos sus términos en un mismo fragmento.
create or replace function public.rag_or_query(lang text, q text)
returns tsquery
language sql
immutable
parallel safe
set search_path = ''
as $$
  select nullif(replace(plainto_tsquery(public.rag_ts_config(lang), public.rag_normalize(q))::text, ' & ', ' | '), '')::tsquery;
$$;

-- ------------------------------------------------------------------
-- Documentos: tipo, contexto del fragmento y vector de texto completo
-- ------------------------------------------------------------------
alter table public.rag_documents
  add column if not exists kind text not null default 'knowledge',
  add column if not exists context text not null default '',
  add column if not exists fts tsvector;

create index if not exists rag_documents_fts_idx on public.rag_documents using gin (fts);
create index if not exists rag_documents_lang_kind_idx on public.rag_documents (lang, kind);

update public.rag_documents
set fts = to_tsvector(public.rag_ts_config(lang), public.rag_normalize(title || ' ' || context || ' ' || content));

-- Sincroniza el set completo de documentos (ver scripts/rag/build-knowledge.mjs).
-- Si cambia el contenido o el contexto, el embedding queda pendiente.
create or replace function public.rag_sync(docs jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  upserted int;
  removed int;
begin
  insert into public.rag_documents as d (id, lang, kind, source, title, context, content, content_hash, embedding, fts, updated_at)
  select x.id, x.lang, coalesce(x.kind, 'knowledge'), x.source, x.title, coalesce(x.context, ''), x.content, x.content_hash, null,
         to_tsvector(public.rag_ts_config(x.lang), public.rag_normalize(x.title || ' ' || coalesce(x.context, '') || ' ' || x.content)),
         now()
  from jsonb_to_recordset(docs) as x(id text, lang text, kind text, source text, title text, context text, content text, content_hash text)
  on conflict (id) do update
    set lang = excluded.lang,
        kind = excluded.kind,
        source = excluded.source,
        title = excluded.title,
        context = excluded.context,
        content = excluded.content,
        content_hash = excluded.content_hash,
        fts = excluded.fts,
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

-- Búsqueda híbrida: semántica (coseno) + palabras clave (texto completo),
-- fusionadas con Reciprocal Rank Fusion. Las siglas y nombres propios
-- ("n8n", "EFISAT") se resuelven por palabras clave; las paráfrasis, por significado.
create or replace function public.rag_hybrid_search(
  query_text text,
  query_embedding extensions.vector(768),
  match_lang text,
  match_count int default 20,
  kinds text[] default null,
  rrf_k int default 50
)
returns table (
  id text, kind text, title text, context text, content text, source text,
  similarity float, keyword_rank float, score float
)
language sql
stable
set search_path = ''
as $$
  with q as (
    select public.rag_or_query(match_lang, query_text) as tsq
  ),
  docs as (
    select d.*
    from public.rag_documents d
    where d.lang = match_lang
      and d.embedding is not null
      and (kinds is null or d.kind = any (kinds))
  ),
  semantic as (
    select d.id,
           1 - (d.embedding operator(extensions.<=>) query_embedding) as similarity,
           row_number() over (order by d.embedding operator(extensions.<=>) query_embedding) as r
    from docs d
    order by r
    limit 30
  ),
  keyword as (
    select d.id,
           ts_rank_cd(d.fts, q.tsq) as krank,
           row_number() over (order by ts_rank_cd(d.fts, q.tsq) desc) as r
    from docs d, q
    where q.tsq is not null and d.fts @@ q.tsq
    order by r
    limit 30
  )
  select d.id, d.kind, d.title, d.context, d.content, d.source,
         coalesce(s.similarity, 1 - (d.embedding operator(extensions.<=>) query_embedding))::float as similarity,
         coalesce(k.krank, 0)::float as keyword_rank,
         (coalesce(1.0 / (rrf_k + s.r), 0) + coalesce(1.0 / (rrf_k + k.r), 0))::float as score
  from docs d
  left join semantic s on s.id = d.id
  left join keyword k on k.id = d.id
  where s.id is not null or k.id is not null
  order by score desc
  limit least(greatest(match_count, 1), 30);
$$;

-- ------------------------------------------------------------------
-- Datos estructurados (los mismos del sitio, para responder con exactitud
-- preguntas de cálculo o filtro: años con una tecnología, proyectos con X…)
-- ------------------------------------------------------------------
create table if not exists public.rag_technologies (
  id      text primary key,
  label   text not null,
  aliases text[] not null default '{}',
  groups  jsonb not null default '[]'
);

create table if not exists public.rag_experiences (
  id         text primary key,
  company    text not null,
  role       jsonb not null,
  period     jsonb not null,
  location   jsonb,
  summary    jsonb,
  start_date date not null,
  end_date   date,
  is_current boolean not null default false,
  sort       int not null default 0
);

create table if not exists public.rag_projects (
  id            text primary key,
  title         jsonb not null,
  context       text not null,
  role          jsonb,
  summary       jsonb,
  experience_id text references public.rag_experiences (id) on delete set null,
  links         jsonb not null default '[]',
  featured      boolean not null default false,
  sort          int not null default 0
);

create table if not exists public.rag_courses (
  id             text primary key,
  title          jsonb not null,
  issuer         text not null,
  date           jsonb not null,
  issued_on      date,
  credential_url text,
  sort           int not null default 0
);

create table if not exists public.rag_education (
  id          text primary key,
  degree      jsonb not null,
  institution text not null,
  period      jsonb,
  status      jsonb,
  detail      jsonb,
  sort        int not null default 0
);

create table if not exists public.rag_item_technologies (
  item_kind text not null check (item_kind in ('experience', 'project', 'course')),
  item_id   text not null,
  tech_id   text not null references public.rag_technologies (id) on delete cascade,
  primary key (item_kind, item_id, tech_id)
);
create index if not exists rag_item_technologies_tech_idx on public.rag_item_technologies (tech_id);

alter table public.rag_technologies enable row level security;
alter table public.rag_experiences enable row level security;
alter table public.rag_projects enable row level security;
alter table public.rag_courses enable row level security;
alter table public.rag_education enable row level security;
alter table public.rag_item_technologies enable row level security;

-- Versión de la base de conocimiento: invalida la caché de respuestas cuando cambia algo.
create table if not exists public.rag_meta (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);
alter table public.rag_meta enable row level security;

create or replace function public.rag_kb_version()
returns text
language sql
stable
set search_path = ''
as $$
  select md5(
    coalesce((select string_agg(content_hash, ',' order by id) from public.rag_documents), '') || '|' ||
    coalesce((select value from public.rag_meta where key = 'structured_hash'), '')
  );
$$;

-- Reemplaza todos los datos estructurados en una transacción.
create or replace function public.rag_sync_structured(payload jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
begin
  delete from public.rag_item_technologies;
  delete from public.rag_projects;
  delete from public.rag_experiences;
  delete from public.rag_courses;
  delete from public.rag_education;
  delete from public.rag_technologies;

  insert into public.rag_technologies (id, label, aliases, groups)
  select x.id, x.label, coalesce(x.aliases, '{}'), coalesce(x.groups, '[]')
  from jsonb_to_recordset(payload -> 'technologies') as x(id text, label text, aliases text[], groups jsonb);

  insert into public.rag_experiences (id, company, role, period, location, summary, start_date, end_date, is_current, sort)
  select x.id, x.company, x.role, x.period, x.location, x.summary, x.start_date, x.end_date, coalesce(x.is_current, false), x.sort
  from jsonb_to_recordset(payload -> 'experiences')
    as x(id text, company text, role jsonb, period jsonb, location jsonb, summary jsonb, start_date date, end_date date, is_current boolean, sort int);

  insert into public.rag_projects (id, title, context, role, summary, experience_id, links, featured, sort)
  select x.id, x.title, x.context, x.role, x.summary, x.experience_id, coalesce(x.links, '[]'), coalesce(x.featured, false), x.sort
  from jsonb_to_recordset(payload -> 'projects')
    as x(id text, title jsonb, context text, role jsonb, summary jsonb, experience_id text, links jsonb, featured boolean, sort int);

  insert into public.rag_courses (id, title, issuer, date, issued_on, credential_url, sort)
  select x.id, x.title, x.issuer, x.date, x.issued_on, x.credential_url, x.sort
  from jsonb_to_recordset(payload -> 'courses')
    as x(id text, title jsonb, issuer text, date jsonb, issued_on date, credential_url text, sort int);

  insert into public.rag_education (id, degree, institution, period, status, detail, sort)
  select x.id, x.degree, x.institution, x.period, x.status, x.detail, x.sort
  from jsonb_to_recordset(payload -> 'education')
    as x(id text, degree jsonb, institution text, period jsonb, status jsonb, detail jsonb, sort int);

  insert into public.rag_item_technologies (item_kind, item_id, tech_id)
  select distinct x.item_kind, x.item_id, x.tech_id
  from jsonb_to_recordset(payload -> 'item_technologies') as x(item_kind text, item_id text, tech_id text);

  insert into public.rag_meta (key, value, updated_at)
  values ('structured_hash', md5(payload::text), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();

  return jsonb_build_object(
    'technologies', (select count(*) from public.rag_technologies),
    'experiences', (select count(*) from public.rag_experiences),
    'projects', (select count(*) from public.rag_projects),
    'courses', (select count(*) from public.rag_courses),
    'education', (select count(*) from public.rag_education)
  );
end;
$$;

-- Resuelve el nombre de una tecnología como la escriba la gente (".net", "C#", "pgvector").
create or replace function public.rag_find_technologies(q text)
returns setof public.rag_technologies
language plpgsql
stable
set search_path = ''
as $$
declare
  n text := public.rag_normalize(trim(q));
begin
  if n = '' then
    return;
  end if;
  return query
    select t.* from public.rag_technologies t
    where public.rag_normalize(t.id) = n
       or public.rag_normalize(t.label) = n
       or exists (select 1 from unnest(t.aliases) a where public.rag_normalize(a) = n);
  if found then
    return;
  end if;
  return query
    select t.* from public.rag_technologies t
    where length(n) >= 3
      and (public.rag_normalize(t.label) like '%' || n || '%' or n like '%' || public.rag_normalize(t.label) || '%')
    order by length(t.label)
    limit 3;
end;
$$;

-- Meses entre dos fechas (el último mes cuenta completo).
create or replace function public.rag_months(d1 date, d2 date)
returns numeric
language sql
immutable
set search_path = ''
as $$
  select round(((d2 - d1) + 1) / 30.4375, 1);
$$;

-- Uso de una tecnología: en qué trabajos, proyectos y cursos aparece y cuántos
-- meses de experiencia profesional suma (sin contar dos veces períodos superpuestos).
create or replace function public.rag_technology_usage(q text, lang text)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  techs text[];
  result jsonb;
begin
  select array_agg(id) into techs from public.rag_find_technologies(q);
  if techs is null then
    return jsonb_build_object(
      'query', q,
      'found', false,
      'note', 'No figura en el portfolio / not listed in the portfolio',
      'known_technologies', (select jsonb_agg(label order by label) from public.rag_technologies)
    );
  end if;

  with exp as (
    select e.*, coalesce(e.end_date, current_date) as until
    from public.rag_experiences e
    where exists (
      select 1 from public.rag_item_technologies it
      where it.item_kind = 'experience' and it.item_id = e.id and it.tech_id = any (techs)
    )
  ),
  merged as (
    select unnest(range_agg(daterange(start_date, until, '[]'))) as r from exp
  )
  select jsonb_build_object(
    'query', q,
    'found', true,
    'technologies', (select jsonb_agg(label) from public.rag_technologies where id = any (techs)),
    'professional_months', coalesce((select sum(public.rag_months(lower(r), upper(r) - 1)) from merged), 0),
    'professional_years', coalesce(round((select sum(public.rag_months(lower(r), upper(r) - 1)) from merged) / 12, 1), 0),
    'experiences', coalesce((
      select jsonb_agg(jsonb_build_object(
        'company', company,
        'role', role ->> lang,
        'period', period ->> lang,
        'current', is_current,
        'months', public.rag_months(start_date, until)
      ) order by start_date desc)
      from exp), '[]'),
    'projects', coalesce((
      select jsonb_agg(jsonb_build_object(
        'title', p.title ->> lang,
        'context', p.context,
        'company', e.company
      ) order by p.sort)
      from public.rag_projects p
      left join public.rag_experiences e on e.id = p.experience_id
      where exists (
        select 1 from public.rag_item_technologies it
        where it.item_kind = 'project' and it.item_id = p.id and it.tech_id = any (techs)
      )), '[]'),
    'courses', coalesce((
      select jsonb_agg(jsonb_build_object('title', c.title ->> lang, 'issuer', c.issuer, 'date', c.date ->> lang) order by c.sort)
      from public.rag_courses c
      where exists (
        select 1 from public.rag_item_technologies it
        where it.item_kind = 'course' and it.item_id = c.id and it.tech_id = any (techs)
      )), '[]'),
    'note', 'professional_months counts only jobs that list the technology; projects and courses are not counted as time.'
  ) into result;
  return result;
end;
$$;

-- Proyectos filtrados por tecnología y/o contexto (work, freelance, academic, personal).
create or replace function public.rag_list_projects(tech text default null, ctx text default null, lang text default 'es')
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  techs text[];
begin
  if tech is not null and trim(tech) <> '' then
    select array_agg(id) into techs from public.rag_find_technologies(tech);
    if techs is null then
      return jsonb_build_object('found', false, 'technology', tech, 'projects', '[]'::jsonb,
        'known_technologies', (select jsonb_agg(label order by label) from public.rag_technologies));
    end if;
  end if;

  return jsonb_build_object(
    'found', true,
    'filters', jsonb_build_object('technology', tech, 'context', ctx),
    'projects', coalesce((
      select jsonb_agg(jsonb_build_object(
        'title', p.title ->> lang,
        'context', p.context,
        'role', p.role ->> lang,
        'company', e.company,
        'featured', p.featured,
        'technologies', (
          select jsonb_agg(t.label order by t.label)
          from public.rag_item_technologies it join public.rag_technologies t on t.id = it.tech_id
          where it.item_kind = 'project' and it.item_id = p.id
        ),
        'links', p.links
      ) order by p.sort)
      from public.rag_projects p
      left join public.rag_experiences e on e.id = p.experience_id
      where (ctx is null or ctx = '' or p.context = ctx)
        and (techs is null or exists (
          select 1 from public.rag_item_technologies it
          where it.item_kind = 'project' and it.item_id = p.id and it.tech_id = any (techs)
        ))), '[]')
  );
end;
$$;

-- Trayectoria completa ordenada, con duraciones calculadas.
create or replace function public.rag_career_timeline(lang text default 'es')
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'today', current_date,
    'experiences', coalesce((
      select jsonb_agg(jsonb_build_object(
        'company', e.company,
        'role', e.role ->> lang,
        'period', e.period ->> lang,
        'current', e.is_current,
        'months', public.rag_months(e.start_date, coalesce(e.end_date, current_date)),
        'technologies', (
          select jsonb_agg(t.label order by t.label)
          from public.rag_item_technologies it join public.rag_technologies t on t.id = it.tech_id
          where it.item_kind = 'experience' and it.item_id = e.id
        )
      ) order by e.start_date desc)
      from public.rag_experiences e), '[]'),
    'total_professional_months', coalesce((
      select sum(public.rag_months(lower(r), upper(r) - 1))
      from (select unnest(range_agg(daterange(start_date, coalesce(end_date, current_date), '[]'))) as r
            from public.rag_experiences) m), 0),
    'education', coalesce((
      select jsonb_agg(jsonb_build_object(
        'degree', ed.degree ->> lang,
        'institution', ed.institution,
        'period', ed.period ->> lang,
        'status', ed.status ->> lang
      ) order by ed.sort)
      from public.rag_education ed), '[]'),
    'courses', coalesce((
      select jsonb_agg(jsonb_build_object('title', c.title ->> lang, 'issuer', c.issuer, 'date', c.date ->> lang) order by c.sort)
      from public.rag_courses c), '[]')
  );
$$;

-- ------------------------------------------------------------------
-- Caché semántica de respuestas (solo primeras preguntas, sin historial)
-- ------------------------------------------------------------------
create table if not exists public.rag_answer_cache (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  last_hit_at timestamptz,
  hits        int not null default 0,
  lang        text not null,
  kb_version  text not null,
  question    text not null,
  embedding   extensions.vector(768) not null,
  answer      text not null,
  citations   jsonb not null default '[]',
  steps       jsonb not null default '[]'
);
alter table public.rag_answer_cache enable row level security;

create or replace function public.rag_cache_lookup(
  query_embedding extensions.vector(768),
  match_lang text,
  min_similarity float default 0.95
)
returns table (id bigint, answer text, citations jsonb, steps jsonb, similarity float)
language plpgsql
set search_path = ''
as $$
declare
  current_version text := public.rag_kb_version();
begin
  -- Fuera lo viejo: otra versión de la base o más de 14 días.
  delete from public.rag_answer_cache c
  where c.kb_version <> current_version or c.created_at < now() - interval '14 days';

  return query
    with best as (
      select c.id, c.answer, c.citations, c.steps,
             (1 - (c.embedding operator(extensions.<=>) query_embedding))::float as similarity
      from public.rag_answer_cache c
      where c.lang = match_lang
      order by c.embedding operator(extensions.<=>) query_embedding
      limit 1
    ),
    hit as (
      update public.rag_answer_cache c
      set hits = c.hits + 1, last_hit_at = now()
      from best b
      where c.id = b.id and b.similarity >= min_similarity
      returning c.id
    )
    select b.* from best b join hit h on h.id = b.id;
end;
$$;

-- ------------------------------------------------------------------
-- Telemetría de cada respuesta (sigue sin IP ni identificadores)
-- ------------------------------------------------------------------
alter table public.rag_questions
  add column if not exists mode text not null default 'chat',
  add column if not exists cached boolean not null default false,
  add column if not exists is_eval boolean not null default false,
  add column if not exists model text,
  add column if not exists latency_ms int,
  add column if not exists llm_calls int,
  add column if not exists tools text[],
  add column if not exists flags text[],
  add column if not exists retrieved jsonb,
  add column if not exists grounding jsonb,
  add column if not exists answer_chars int,
  add column if not exists embedding extensions.vector(768);

create index if not exists rag_questions_created_idx on public.rag_questions (created_at desc);

-- ------------------------------------------------------------------
-- Caché genérica con vencimiento (p. ej. actividad pública de GitHub)
-- ------------------------------------------------------------------
create table if not exists public.rag_kv (
  key        text primary key,
  value      jsonb not null,
  expires_at timestamptz not null
);
alter table public.rag_kv enable row level security;

-- ------------------------------------------------------------------
-- Permisos: nada para anon/authenticated, todo explícito para service_role
-- (en este proyecto las tablas nuevas no heredan permisos).
-- ------------------------------------------------------------------
revoke all on
  public.rag_technologies, public.rag_experiences, public.rag_projects, public.rag_courses,
  public.rag_education, public.rag_item_technologies, public.rag_meta, public.rag_answer_cache, public.rag_kv
from anon, authenticated;

grant select, insert, update, delete on
  public.rag_technologies, public.rag_experiences, public.rag_projects, public.rag_courses,
  public.rag_education, public.rag_item_technologies, public.rag_meta, public.rag_answer_cache, public.rag_kv
to service_role;
grant usage, select on all sequences in schema public to service_role;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.rag_normalize(text)',
    'public.rag_ts_config(text)',
    'public.rag_or_query(text, text)',
    'public.rag_sync(jsonb)',
    'public.rag_hybrid_search(text, extensions.vector, text, int, text[], int)',
    'public.rag_kb_version()',
    'public.rag_sync_structured(jsonb)',
    'public.rag_find_technologies(text)',
    'public.rag_months(date, date)',
    'public.rag_technology_usage(text, text)',
    'public.rag_list_projects(text, text, text)',
    'public.rag_career_timeline(text)',
    'public.rag_cache_lookup(extensions.vector, text, float)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
