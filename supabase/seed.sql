-- ============================================================
-- Catalog seed per spec §3.
-- ALL PRICES AND STOCK ARE PLACEHOLDERS ("לעדכון") — the owner sets real values in the admin panel.
-- Safe to run once on an empty catalog.
-- ============================================================
do $$
declare
  c_chairs uuid; c_tables uuid; c_grass uuid; c_cloths uuid; c_covers uuid; c_arches uuid;
  p uuid;
  t text;
  col text;
  sz text;
  i int;
  colors5 text[] := array['אפור','לבן','שחור','זהב','כחול כהה'];
begin
  if exists (select 1 from categories) then
    raise notice 'catalog already seeded, skipping';
    return;
  end if;

  insert into categories(slug, name, sort) values ('chairs', 'כיסאות', 1) returning id into c_chairs;
  insert into categories(slug, name, sort) values ('tables', 'שולחנות', 2) returning id into c_tables;
  insert into categories(slug, name, sort) values ('grass', 'דשא', 3) returning id into c_grass;
  insert into categories(slug, name, sort) values ('tablecloths', 'מפות', 4) returning id into c_cloths;
  insert into categories(slug, name, sort) values ('chair-covers', 'כיסויי כיסאות', 5) returning id into c_covers;
  insert into categories(slug, name, sort) values ('arches', 'קשתות מעבר', 6) returning id into c_arches;

  -- 3.1 chairs: 3 types × black/white/gold
  i := 0;
  foreach t in array array['כיסא דגם א׳','כיסא דגם ב׳','כיסא דגם ג׳'] loop
    i := i + 1;
    insert into products(category_id, name, description, base_daily_price, unit_label, sort)
    values (c_chairs, t, 'לעדכון: תיאור הכיסא', 5, 'כיסא', i) returning id into p;
    foreach col in array array['שחור','לבן','זהב'] loop
      insert into product_variants(product_id, color, total_stock) values (p, col, 300);
    end loop;
  end loop;

  -- 3.2 tables: 3 types × large/small
  i := 0;
  foreach t in array array['שולחן דגם א׳','שולחן דגם ב׳','שולחן דגם ג׳'] loop
    i := i + 1;
    insert into products(category_id, name, description, base_daily_price, unit_label, sort)
    values (c_tables, t, 'לעדכון: תיאור השולחן', 20, 'שולחן', i) returning id into p;
    foreach sz in array array['גדול','קטן'] loop
      insert into product_variants(product_id, size_or_type, total_stock) values (p, sz, 40);
    end loop;
  end loop;

  -- 3.3 grass: one product, two thickness variants, rented per roll
  insert into products(category_id, name, description, base_daily_price, unit_label, attributes, sort)
  values (c_grass, 'דשא סינטטי', 'הדשא מושכר לפי גלילים בגודל קבוע. לעדכון: גודל הגליל.', 10, 'גליל',
          '{"roll_size": "לעדכון"}', 1)
  returning id into p;
  insert into product_variants(product_id, size_or_type, total_stock) values (p, 'עובי 5 ס"מ', 30);
  insert into product_variants(product_id, size_or_type, total_stock) values (p, 'עובי 10 ס"מ', 30);

  -- 3.4 tablecloths: 5 colors
  insert into products(category_id, name, description, base_daily_price, unit_label, sort)
  values (c_cloths, 'מפה לשולחן', 'לעדכון: מידות המפה', 15, 'מפה', 1) returning id into p;
  foreach col in array colors5 loop
    insert into product_variants(product_id, color, total_stock) values (p, col, 100);
  end loop;

  -- 3.5 chair covers: 5 colors
  insert into products(category_id, name, description, base_daily_price, unit_label, sort)
  values (c_covers, 'כיסוי כיסא', 'לעדכון: תיאור הכיסוי', 3, 'כיסוי', 1) returning id into p;
  foreach col in array colors5 loop
    insert into product_variants(product_id, color, total_stock) values (p, col, 300);
  end loop;

  -- 3.6 aisle arches: 4 types, single default variant each
  i := 0;
  foreach t in array array['קשת דגם א׳','קשת דגם ב׳','קשת דגם ג׳','קשת דגם ד׳'] loop
    i := i + 1;
    insert into products(category_id, name, description, base_daily_price, unit_label, sort)
    values (c_arches, t, 'לעדכון: תיאור הקשת', 150, 'קשת', i) returning id into p;
    insert into product_variants(product_id, total_stock) values (p, 3);
  end loop;
end $$;

-- To make a user admin after they register:
--   update profiles set role = 'admin' where email = 'owner@example.com';
