-- rag_sync_structured se llama por PostgREST, donde pg_safeupdate rechaza DELETE sin WHERE.
-- Mismo cuerpo que en 20261203120000_rag_agent.sql, con 'where true' explícito.
create or replace function public.rag_sync_structured(payload jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
begin
  delete from public.rag_item_technologies where true;
  delete from public.rag_projects where true;
  delete from public.rag_experiences where true;
  delete from public.rag_courses where true;
  delete from public.rag_education where true;
  delete from public.rag_technologies where true;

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
