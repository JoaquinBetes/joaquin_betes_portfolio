-- En este proyecto las tablas nuevas no heredan permisos para service_role:
-- se otorgan explícitamente (las Edge Functions usan ese rol).
grant usage on schema public to service_role;
grant select, insert, update, delete on public.rag_documents, public.rag_rate_limits, public.rag_questions to service_role;
grant usage, select on all sequences in schema public to service_role;
