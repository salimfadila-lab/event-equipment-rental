-- ============================================================
-- Business logic: availability, atomic ordering, payments, admin ops
--
-- Rules:
--   billing days = end - start + 1                 (both dates inclusive)
--   block range  = [start - 1, end + 1]            (1 buffer day each side)
--   available    = total_stock - max over each day in block range of qty used that day
--   an allocation is active when its order is paid/confirmed (not cancelled)
--   or is pending payment with an unexpired hold.
-- ============================================================

-- Is the allocation's order currently holding stock?
create or replace function allocation_is_active(p_status order_status, p_hold_expires timestamptz)
returns boolean language sql stable as $$
  select case
    when p_status = 'cancelled' then false
    when p_status = 'pending_payment' then coalesce(p_hold_expires > now(), false)
    else true
  end;
$$;

-- ------------------------------------------------------------
-- Availability for a set of variants over a rental period.
-- ------------------------------------------------------------
create or replace function get_availability(p_variant_ids uuid[], p_start date, p_end date)
returns table(variant_id uuid, total_stock int, used int, available int)
language sql stable security definer set search_path = public as $$
  with days as (
    select d::date as day
      from generate_series((p_start - 1)::timestamp, (p_end + 1)::timestamp, interval '1 day') d
  ),
  v as (
    select pv.id, pv.total_stock from product_variants pv where pv.id = any(p_variant_ids)
  ),
  daily as (
    select v.id, days.day, coalesce(sum(a.qty), 0) as used
      from v
      cross join days
      left join inventory_allocations a
             on a.variant_id = v.id
            and days.day between a.block_start and a.block_end
            and exists (select 1 from orders o
                         where o.id = a.order_id
                           and allocation_is_active(o.order_status, o.hold_expires_at))
     group by v.id, days.day
  )
  select v.id,
         v.total_stock,
         coalesce(max(d.used), 0)::int,
         greatest(v.total_stock - coalesce(max(d.used), 0), 0)::int
    from v left join daily d on d.id = v.id
   group by v.id, v.total_stock;
$$;

-- Per-day usage for the admin availability calendar.
create or replace function get_variant_usage(p_variant_id uuid, p_from date, p_to date)
returns table(day date, used int, total_stock int)
language sql stable security definer set search_path = public as $$
  select d::date,
         coalesce((select sum(a.qty) from inventory_allocations a
                     join orders o on o.id = a.order_id
                    where a.variant_id = p_variant_id
                      and d::date between a.block_start and a.block_end
                      and allocation_is_active(o.order_status, o.hold_expires_at)), 0)::int,
         (select pv.total_stock from product_variants pv where pv.id = p_variant_id)
    from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') d
   where is_admin();
$$;

-- ------------------------------------------------------------
-- Effective daily price of a variant (variant override or product base price).
-- ------------------------------------------------------------
create or replace function variant_daily_price(p_variant_id uuid)
returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(pv.daily_price, p.base_daily_price)
    from product_variants pv join products p on p.id = pv.product_id
   where pv.id = p_variant_id;
$$;

-- ------------------------------------------------------------
-- Create an order and hold its stock atomically.
--   p_items:   [{"variant_id": "...", "qty": 10}, ...]
--   p_address: {"city","street","house_no","venue_name","directions"}
-- Raises:
--   NOT_AUTHENTICATED, INVALID_DATES, INVALID_INSTALLMENTS, EMPTY_ORDER,
--   INVALID_ADDRESS, VARIANT_UNAVAILABLE:<id>, INSUFFICIENT_STOCK:<id>:<available>
-- ------------------------------------------------------------
create or replace function create_order_with_hold(
  p_start date,
  p_end date,
  p_items jsonb,
  p_address jsonb,
  p_installments int,
  p_idempotency_key text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid          uuid := auth.uid();
  v_order_id     uuid;
  v_days         int;
  v_ttl          int;
  v_max_inst     int;
  v_total        numeric := 0;
  v_avail        int;
  v_price        numeric;
  v_name         text;
  r              record;
begin
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  -- idempotency: same key → same order
  select id into v_order_id from orders
   where idempotency_key = p_idempotency_key and customer_id = v_uid;
  if found then
    return v_order_id;
  end if;

  if p_start is null or p_end is null or p_end < p_start or p_start <= current_date then
    raise exception 'INVALID_DATES';
  end if;

  select (value #>> '{}')::int into v_max_inst from settings where key = 'max_installments';
  if p_installments is null or p_installments < 1 or p_installments > coalesce(v_max_inst, 12) then
    raise exception 'INVALID_INSTALLMENTS';
  end if;

  if coalesce(trim(p_address->>'city'), '') = ''
     or coalesce(trim(p_address->>'street'), '') = ''
     or coalesce(trim(p_address->>'house_no'), '') = '' then
    raise exception 'INVALID_ADDRESS';
  end if;

  -- normalize items: merge duplicates, drop non-positive
  drop table if exists _items;
  create temp table _items on commit drop as
    select (e->>'variant_id')::uuid as variant_id, sum((e->>'qty')::int)::int as qty
      from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) e
     where (e->>'qty')::int > 0
     group by 1;

  if not exists (select 1 from _items) then
    raise exception 'EMPTY_ORDER';
  end if;

  -- opportunistic cleanup of long-expired holds
  perform release_expired_holds();

  -- lock the variant rows in a stable order: serializes concurrent orders on the same stock
  perform 1 from product_variants
   where id in (select variant_id from _items)
   order by id
     for update;

  v_days := p_end - p_start + 1;

  for r in select i.variant_id, i.qty from _items i order by i.variant_id loop
    if not exists (
      select 1 from product_variants pv join products p on p.id = pv.product_id
                                        join categories c on c.id = p.category_id
       where pv.id = r.variant_id and pv.is_active and p.is_active and c.is_active
    ) then
      raise exception 'VARIANT_UNAVAILABLE:%', r.variant_id;
    end if;

    select ga.available into v_avail from get_availability(array[r.variant_id], p_start, p_end) ga;
    if coalesce(v_avail, 0) < r.qty then
      raise exception 'INSUFFICIENT_STOCK:%:%', r.variant_id, coalesce(v_avail, 0);
    end if;
  end loop;

  select coalesce((value #>> '{}')::int, 15) into v_ttl from settings where key = 'hold_ttl_minutes';

  begin
    insert into orders (customer_id, start_date, end_date, block_start, block_end, billing_days,
                        city, street, house_no, venue_name, directions,
                        total, installments, idempotency_key, hold_expires_at)
    values (v_uid, p_start, p_end, p_start - 1, p_end + 1, v_days,
            trim(p_address->>'city'), trim(p_address->>'street'), trim(p_address->>'house_no'),
            coalesce(trim(p_address->>'venue_name'), ''), coalesce(trim(p_address->>'directions'), ''),
            0, p_installments, p_idempotency_key, now() + make_interval(mins => coalesce(v_ttl, 15)))
    returning id into v_order_id;
  exception when unique_violation then
    -- concurrent duplicate submit with the same key
    select id into v_order_id from orders where idempotency_key = p_idempotency_key and customer_id = v_uid;
    if v_order_id is null then raise; end if;
    return v_order_id;
  end;

  for r in select i.variant_id, i.qty from _items i loop
    v_price := variant_daily_price(r.variant_id);
    select trim(concat_ws(' · ', p.name, pv.size_or_type, pv.color)) into v_name
      from product_variants pv join products p on p.id = pv.product_id where pv.id = r.variant_id;

    insert into order_items (order_id, variant_id, item_name, qty, unit_daily_price, billing_days, line_total)
    values (v_order_id, r.variant_id, v_name, r.qty, v_price, v_days, v_price * r.qty * v_days);

    insert into inventory_allocations (variant_id, order_id, block_start, block_end, qty)
    values (r.variant_id, v_order_id, p_start - 1, p_end + 1, r.qty);

    v_total := v_total + v_price * r.qty * v_days;
  end loop;

  update orders set total = v_total where id = v_order_id;
  return v_order_id;
end $$;

-- ------------------------------------------------------------
-- Release stock held by unpaid orders whose hold expired.
-- ------------------------------------------------------------
create or replace function release_expired_holds()
returns int language plpgsql security definer set search_path = public as $$
declare v_count int;
begin
  with expired as (
    select id from orders
     where order_status = 'pending_payment'
       and hold_expires_at < now()
  ), del as (
    delete from inventory_allocations a using expired e where a.order_id = e.id returning a.order_id
  )
  select count(distinct order_id) into v_count from del;
  return coalesce(v_count, 0);
end $$;

-- ------------------------------------------------------------
-- Payment confirmation (server-side only, after verifying provider callback).
-- Idempotent. If the hold expired, stock is re-checked and re-held.
-- Returns true when the order is (now) paid & confirmed.
-- ------------------------------------------------------------
create or replace function confirm_payment(
  p_order_id uuid, p_provider text, p_txn_id text, p_amount numeric, p_raw jsonb default '{}'::jsonb
) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  o     orders%rowtype;
  r     record;
  v_ok  boolean := true;
  v_avail int;
begin
  select * into o from orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;

  if o.payment_status = 'paid' then
    return true;  -- already confirmed (duplicate callback)
  end if;

  if o.order_status <> 'pending_payment' then
    raise exception 'ORDER_NOT_PAYABLE';
  end if;

  if round(p_amount, 2) <> round(o.total, 2) then
    insert into payments(order_id, amount, installments, provider, provider_txn_id, status, raw)
    values (o.id, p_amount, o.installments, p_provider, p_txn_id, 'failed', p_raw || '{"reason":"amount_mismatch"}')
    on conflict do nothing;
    raise exception 'AMOUNT_MISMATCH';
  end if;

  -- hold expired → re-validate stock under lock and re-create allocations
  if o.hold_expires_at is null or o.hold_expires_at <= now()
     or not exists (select 1 from inventory_allocations where order_id = o.id) then
    perform 1 from product_variants
     where id in (select variant_id from order_items where order_id = o.id)
     order by id for update;

    delete from inventory_allocations where order_id = o.id;

    for r in select variant_id, sum(qty)::int qty from order_items where order_id = o.id group by variant_id loop
      select ga.available into v_avail from get_availability(array[r.variant_id], o.start_date, o.end_date) ga;
      if coalesce(v_avail, 0) < r.qty then
        v_ok := false;
        exit;
      end if;
      insert into inventory_allocations (variant_id, order_id, block_start, block_end, qty)
      values (r.variant_id, o.id, o.block_start, o.block_end, r.qty);
    end loop;

    if not v_ok then
      delete from inventory_allocations where order_id = o.id;
      update orders set payment_status = 'failed' where id = o.id;
      insert into payments(order_id, amount, installments, provider, provider_txn_id, status, raw)
      values (o.id, p_amount, o.installments, p_provider, p_txn_id, 'failed', p_raw || '{"reason":"stock_lost_after_hold_expired"}')
      on conflict do nothing;
      return false;
    end if;
  end if;

  insert into payments(order_id, amount, installments, provider, provider_txn_id, status, raw)
  values (o.id, p_amount, o.installments, p_provider, p_txn_id, 'paid', p_raw)
  on conflict do nothing;

  update orders
     set payment_status = 'paid',
         order_status   = 'confirmed',
         confirmed_at   = now(),
         hold_expires_at = null
   where id = o.id;

  return true;
end $$;

create or replace function fail_payment(
  p_order_id uuid, p_provider text, p_txn_id text, p_raw jsonb default '{}'::jsonb
) returns void
language plpgsql security definer set search_path = public as $$
declare o orders%rowtype;
begin
  select * into o from orders where id = p_order_id for update;
  if not found or o.payment_status = 'paid' then return; end if;

  delete from inventory_allocations where order_id = o.id;
  update orders set payment_status = 'failed', hold_expires_at = null where id = o.id;
  insert into payments(order_id, amount, installments, provider, provider_txn_id, status, raw)
  values (o.id, o.total, o.installments, p_provider, p_txn_id, 'failed', p_raw)
  on conflict do nothing;
end $$;

-- ------------------------------------------------------------
-- Admin: change total stock, refusing to go below future allocated peak.
-- ------------------------------------------------------------
create or replace function set_variant_stock(p_variant_id uuid, p_new_total int)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_peak int;
  v_last date;
begin
  if not is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_new_total < 0 then raise exception 'INVALID_STOCK'; end if;

  perform 1 from product_variants where id = p_variant_id for update;

  select max(a.block_end) into v_last
    from inventory_allocations a join orders o on o.id = a.order_id
   where a.variant_id = p_variant_id and a.block_end >= current_date
     and allocation_is_active(o.order_status, o.hold_expires_at);

  if v_last is not null then
    select coalesce(max(s.used), 0) into v_peak from (
      select (select coalesce(sum(a.qty), 0) from inventory_allocations a join orders o on o.id = a.order_id
               where a.variant_id = p_variant_id
                 and d::date between a.block_start and a.block_end
                 and allocation_is_active(o.order_status, o.hold_expires_at)) as used
        from generate_series(current_date::timestamp, v_last::timestamp, interval '1 day') d
    ) s;
    if p_new_total < v_peak then
      raise exception 'STOCK_BELOW_ALLOCATED:%', v_peak;
    end if;
  end if;

  update product_variants set total_stock = p_new_total where id = p_variant_id;
end $$;

-- ------------------------------------------------------------
-- Admin: change order status. Cancelling releases stock.
-- ------------------------------------------------------------
create or replace function admin_set_order_status(p_order_id uuid, p_status order_status)
returns void language plpgsql security definer set search_path = public as $$
declare o orders%rowtype;
begin
  if not is_admin() then raise exception 'FORBIDDEN'; end if;
  select * into o from orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;

  if p_status not in ('cancelled') and o.payment_status <> 'paid' then
    raise exception 'ORDER_NOT_PAID';
  end if;
  if p_status = 'pending_payment' then
    raise exception 'INVALID_STATUS';
  end if;

  if p_status = 'cancelled' then
    delete from inventory_allocations where order_id = o.id;
  end if;

  update orders set order_status = p_status where id = o.id;
end $$;

-- ------------------------------------------------------------
-- Permissions
-- ------------------------------------------------------------
revoke all on function get_availability(uuid[], date, date) from public;
grant execute on function get_availability(uuid[], date, date) to anon, authenticated, service_role;

revoke all on function create_order_with_hold(date, date, jsonb, jsonb, int, text) from public;
grant execute on function create_order_with_hold(date, date, jsonb, jsonb, int, text) to authenticated;

-- payment state changes only from the server (service role) after verifying the provider
revoke all on function confirm_payment(uuid, text, text, numeric, jsonb) from public, anon, authenticated;
grant execute on function confirm_payment(uuid, text, text, numeric, jsonb) to service_role;
revoke all on function fail_payment(uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function fail_payment(uuid, text, text, jsonb) to service_role;

revoke all on function release_expired_holds() from public, anon, authenticated;
grant execute on function release_expired_holds() to service_role;

revoke all on function set_variant_stock(uuid, int) from public, anon;
grant execute on function set_variant_stock(uuid, int) to authenticated;
revoke all on function admin_set_order_status(uuid, order_status) from public, anon;
grant execute on function admin_set_order_status(uuid, order_status) to authenticated;
revoke all on function get_variant_usage(uuid, date, date) from public, anon;
grant execute on function get_variant_usage(uuid, date, date) to authenticated;

-- direct stock edits by admins go through set_variant_stock; block raw updates of total_stock below allocation
-- (the admin UI only uses the function; RLS still allows admins to edit other variant fields)
