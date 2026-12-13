-- ============================================================
-- Supabase compatibility shim for Neon Postgres.
--
-- Run `neon deploy` (Neon Auth + Data API) BEFORE this: Neon creates the `auth` schema
-- (auth.uid() reads the Neon Auth JWT on each Data API request) and the `authenticated` /
-- `anonymous` roles. That schema is owned by Neon, so the app cannot add objects to it.
--
-- The migrations in supabase/migrations/ were written for Supabase. scripts/neon-migrate.mjs
-- rewrites their `auth.users` / `auth.uid()` references to the `supa_auth` stand-ins below, so they
-- run unchanged otherwise. Real users live in neon_auth."user" (see neon/migrations/).
-- ============================================================

create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $$;

create schema if not exists supa_auth;

-- Placeholder for the original foreign key; neon/migrations/ repoints profiles to neon_auth."user".
create table if not exists supa_auth.users (
  id                  uuid primary key default gen_random_uuid(),
  email               text,
  raw_user_meta_data  jsonb not null default '{}'::jsonb,
  created_at          timestamptz not null default now()
);

-- Current user id from the Neon Auth JWT. SECURITY DEFINER because the Data API roles have no
-- USAGE on Neon's `auth` schema; it only forwards the id of the caller's own verified token.
create or replace function supa_auth.uid() returns uuid
language sql stable security definer set search_path = '' as $$
  select auth.uid();
$$;
grant usage on schema supa_auth to public;

create schema if not exists storage;

create table if not exists storage.buckets (
  id      text primary key,
  name    text not null,
  public  boolean not null default false
);

create table if not exists storage.objects (
  id         uuid primary key default gen_random_uuid(),
  bucket_id  text references storage.buckets(id),
  name       text,
  created_at timestamptz not null default now()
);
alter table storage.objects enable row level security;
