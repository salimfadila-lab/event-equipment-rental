-- ============================================================
-- Move identity from Supabase Auth to Neon Auth (Managed Better Auth) + Neon Data API.
--
-- * Users now live in neon_auth."user" (managed by Neon Auth). profiles.id points there.
--   The app creates the profile row itself after sign-up (lib/supabase/server.ts ensureProfile).
-- * auth.uid() is now provided by the Data API (pg_session_jwt): it returns the `sub` of the
--   Neon Auth JWT on the request. RLS policies and order functions reach it through supa_auth.uid().
-- * The Data API runs requests as the `authenticated` / `anonymous` roles; grant them what
--   Supabase granted `authenticated` / `anon` by default. RLS still decides which rows they see.
-- ============================================================

-- profiles → Neon Auth users
alter table profiles drop constraint if exists profiles_id_fkey;
alter table profiles add constraint profiles_id_fkey
  foreign key (id) references neon_auth."user"(id) on delete cascade;

-- Policies call supa_auth.uid(); make sure it forwards to the Data API's auth.uid() (same as compat.sql).
create or replace function supa_auth.uid() returns uuid
language sql stable security definer set search_path = '' as $$
  select auth.uid();
$$;
grant usage on schema supa_auth to public;

-- Data API roles
grant usage on schema public to authenticated, anonymous;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on categories, products, product_variants, settings to anonymous;
grant usage, select on all sequences in schema public to authenticated;
revoke all on public._migrations from authenticated, anonymous;

grant execute on function get_availability(uuid[], date, date) to anonymous, authenticated;
grant execute on function create_order_with_hold(date, date, jsonb, jsonb, int, text) to authenticated;
grant execute on function set_variant_stock(uuid, int) to authenticated;
grant execute on function admin_set_order_status(uuid, order_status) to authenticated;
grant execute on function get_variant_usage(uuid, date, date) to authenticated;
-- confirm_payment / fail_payment / release_expired_holds stay server-only (database owner).
