-- ============================================================
-- Event equipment rental — core schema
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- enums ----------
create type user_role as enum ('customer', 'admin');

create type order_status as enum (
  'pending_payment',  -- ממתינה לתשלום
  'confirmed',        -- אושרה
  'preparing',        -- בהכנה
  'delivered',        -- נמסרה ללקוח
  'awaiting_pickup',  -- ממתינה לאיסוף
  'completed',        -- הוחזרה והושלמה
  'cancelled'         -- בוטלה
);

create type payment_status as enum ('pending', 'paid', 'failed', 'refunded');

-- ---------- users ----------
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null default '',
  phone       text not null default '',
  email       text not null default '',
  role        user_role not null default 'customer',
  created_at  timestamptz not null default now()
);

-- ---------- catalog ----------
create table categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null,
  image_url  text,
  sort       int not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

create table products (
  id                uuid primary key default gen_random_uuid(),
  category_id       uuid not null references categories(id) on delete restrict,
  name              text not null,
  description       text not null default '',
  image_url         text,
  base_daily_price  numeric(10,2) not null check (base_daily_price >= 0),
  unit_label        text not null default 'יחידה',
  attributes        jsonb not null default '{}'::jsonb,
  sort              int not null default 0,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now()
);
create index products_category_idx on products(category_id);

-- Every orderable item is a variant. A product with no options has one default variant.
create table product_variants (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references products(id) on delete cascade,
  color         text,
  size_or_type  text,
  image_url     text,
  daily_price   numeric(10,2) check (daily_price is null or daily_price >= 0), -- null → product base price
  total_stock   int not null default 0 check (total_stock >= 0),
  sort          int not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);
create index product_variants_product_idx on product_variants(product_id);

-- ---------- orders ----------
create table orders (
  id               uuid primary key default gen_random_uuid(),
  order_number     bigint generated always as identity (start with 1001) unique,
  customer_id      uuid not null references profiles(id) on delete restrict,
  start_date       date not null,
  end_date         date not null,
  block_start      date not null,
  block_end        date not null,
  billing_days     int  not null check (billing_days >= 1),
  city             text not null,
  street           text not null,
  house_no         text not null,
  venue_name       text not null default '',
  directions       text not null default '',
  total            numeric(12,2) not null check (total >= 0),
  installments     int not null check (installments between 1 and 12),
  order_status     order_status not null default 'pending_payment',
  payment_status   payment_status not null default 'pending',
  idempotency_key  text not null unique,
  hold_expires_at  timestamptz,
  confirmed_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (end_date >= start_date)
);
create index orders_customer_idx on orders(customer_id);
create index orders_dates_idx on orders(start_date, end_date);
create index orders_status_idx on orders(order_status);

create table order_items (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references orders(id) on delete cascade,
  variant_id        uuid not null references product_variants(id) on delete restrict,
  item_name         text not null,          -- snapshot for history
  qty               int not null check (qty > 0),
  unit_daily_price  numeric(10,2) not null, -- price snapshot at order time
  billing_days      int not null,
  line_total        numeric(12,2) not null
);
create index order_items_order_idx on order_items(order_id);

create table payments (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references orders(id) on delete cascade,
  amount           numeric(12,2) not null,
  installments     int not null,
  provider         text not null,
  provider_txn_id  text,
  status           payment_status not null default 'pending',
  raw              jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now()
);
create unique index payments_provider_txn_uidx on payments(provider, provider_txn_id) where provider_txn_id is not null;
create index payments_order_idx on payments(order_id);

-- Stock held for an order over its full block range (rental days + 1 day buffer each side).
create table inventory_allocations (
  id           uuid primary key default gen_random_uuid(),
  variant_id   uuid not null references product_variants(id) on delete restrict,
  order_id     uuid not null references orders(id) on delete cascade,
  block_start  date not null,
  block_end    date not null,
  qty          int not null check (qty > 0),
  check (block_end >= block_start)
);
create index inventory_allocations_variant_dates_idx on inventory_allocations(variant_id, block_start, block_end);
create index inventory_allocations_order_idx on inventory_allocations(order_id);

-- ---------- settings & audit ----------
create table settings (
  key   text primary key,
  value jsonb not null
);

insert into settings(key, value) values
  ('hold_ttl_minutes', '15'),
  ('max_installments', '12'),
  ('low_stock_threshold', '10'),
  ('cancellation_policy', '"מדיניות ביטולים תעודכן על ידי בעל העסק. לפרטים ניתן לפנות אלינו טלפונית."');

create table audit_log (
  id         bigint generated always as identity primary key,
  actor      uuid,
  entity     text not null,
  entity_id  text not null,
  action     text not null,
  diff       jsonb,
  at         timestamptz not null default now()
);
create index audit_log_entity_idx on audit_log(entity, entity_id);

-- ---------- triggers ----------
-- create profile automatically on signup (name/phone from signup metadata)
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, full_name, phone, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.email, '')
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create trigger orders_touch before update on orders
  for each row execute function touch_updated_at();

-- generic audit trigger
create or replace function audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_id text;
  v_diff jsonb;
begin
  if tg_op = 'DELETE' then
    v_id := old.id::text; v_diff := to_jsonb(old);
  elsif tg_op = 'INSERT' then
    v_id := new.id::text; v_diff := to_jsonb(new);
  else
    v_id := new.id::text;
    select jsonb_object_agg(n.key, jsonb_build_object('from', o.value, 'to', n.value))
      into v_diff
      from jsonb_each(to_jsonb(new)) n
      join jsonb_each(to_jsonb(old)) o using (key)
     where n.value is distinct from o.value and n.key <> 'updated_at';
    if v_diff is null then return new; end if;
  end if;
  insert into audit_log(actor, entity, entity_id, action, diff)
  values (auth.uid(), tg_table_name, v_id, lower(tg_op), v_diff);
  return coalesce(new, old);
end $$;

create trigger audit_products after insert or update or delete on products
  for each row execute function audit_row();
create trigger audit_variants after insert or update or delete on product_variants
  for each row execute function audit_row();
create trigger audit_orders after insert or update on orders
  for each row execute function audit_row();
create trigger audit_categories after insert or update or delete on categories
  for each row execute function audit_row();
