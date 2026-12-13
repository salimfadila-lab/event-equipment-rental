-- ============================================================
-- One user-id function for RLS and the order functions: supa_auth.uid().
--
-- auth.uid() (pg_session_jwt) lives in Neon's `auth` schema, which the Data API roles cannot
-- use directly, and it can come back null on a request. supa_auth.uid() runs as the owner and
-- falls back to the `sub` of request.jwt.claims, which the Data API sets per request only after
-- verifying the Neon Auth JWT (clients cannot set it). Both are the caller's own verified id.
-- ============================================================

create or replace function supa_auth.uid() returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce(
    auth.uid(),
    (nullif(current_setting('request.jwt.claims', true), '')::json ->> 'sub')::uuid
  );
$$;

-- Functions created before the migrations were rewritten for Neon still call auth.uid() directly.
do $$
declare
  f oid;
begin
  for f in
    select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prosrc ~ '\mauth\.uid\(\)' and p.prosrc !~ 'supa_auth\.uid'
  loop
    execute regexp_replace(pg_get_functiondef(f), '\mauth\.uid\(\)', 'supa_auth.uid()', 'g');
  end loop;
end $$;

drop function if exists public.zz_whoami();
