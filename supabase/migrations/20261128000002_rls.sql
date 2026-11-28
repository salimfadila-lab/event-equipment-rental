-- ============================================================
-- Row Level Security
-- ============================================================

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

alter table profiles              enable row level security;
alter table categories            enable row level security;
alter table products              enable row level security;
alter table product_variants      enable row level security;
alter table orders                enable row level security;
alter table order_items           enable row level security;
alter table payments              enable row level security;
alter table inventory_allocations enable row level security;
alter table settings              enable row level security;
alter table audit_log             enable row level security;

-- profiles: own row (cannot change own role), admins everything
create policy profiles_select_own on profiles for select using (id = auth.uid() or is_admin());
create policy profiles_update_own on profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and (role = 'customer' or is_admin()));
create policy profiles_admin_all on profiles for all using (is_admin()) with check (is_admin());

-- catalog: everyone reads active rows, admins manage
create policy categories_read on categories for select using (is_active or is_admin());
create policy categories_admin on categories for all using (is_admin()) with check (is_admin());

create policy products_read on products for select using (is_active or is_admin());
create policy products_admin on products for all using (is_admin()) with check (is_admin());

create policy variants_read on product_variants for select using (is_active or is_admin());
create policy variants_admin on product_variants for all using (is_admin()) with check (is_admin());

-- orders: customers read their own, admins read all. Writes only via security definer functions.
create policy orders_read on orders for select using (customer_id = auth.uid() or is_admin());
create policy order_items_read on order_items for select
  using (exists (select 1 from orders o where o.id = order_id and (o.customer_id = auth.uid() or is_admin())));
create policy payments_read on payments for select
  using (exists (select 1 from orders o where o.id = order_id and (o.customer_id = auth.uid() or is_admin())));

create policy allocations_admin_read on inventory_allocations for select using (is_admin());

-- settings: public read (policy text, installments), admin write
create policy settings_read on settings for select using (true);
create policy settings_admin on settings for all using (is_admin()) with check (is_admin());

create policy audit_admin_read on audit_log for select using (is_admin());

-- ---------- storage bucket for product images ----------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy product_images_public_read on storage.objects for select
  using (bucket_id = 'product-images');
create policy product_images_admin_write on storage.objects for insert
  with check (bucket_id = 'product-images' and is_admin());
create policy product_images_admin_update on storage.objects for update
  using (bucket_id = 'product-images' and is_admin());
create policy product_images_admin_delete on storage.objects for delete
  using (bucket_id = 'product-images' and is_admin());
