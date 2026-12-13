import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Category, Product, Variant } from "@/lib/types";
import { effectivePrice, variantLabel } from "@/lib/types";
import { billingDays, lineTotal } from "@/lib/pricing";
import type { Cart } from "@/lib/cart";
import { demoAllVariants, demoAvailable, demoCategories, demoProducts } from "@/lib/demo";
import { hasDatabase, sql } from "@/lib/db";
import { hasAuth } from "@/lib/auth/server";

/**
 * True when sign-in, orders and admin are not connected (Neon Auth + Data API): those screens show a
 * preview notice. The catalog itself may still be live from Neon Postgres — see catalogSource().
 */
export function isDemo() {
  return !isConfigured();
}

export function isConfigured() {
  return Boolean(hasAuth() && process.env.NEON_DATA_API_URL && hasDatabase());
}

/** Where catalog, availability and settings are read from: Neon Postgres when DATABASE_URL is set. */
export function catalogSource(): "neon" | "supabase" | "demo" {
  if (hasDatabase()) return "neon";
  return isConfigured() ? "supabase" : "demo";
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CATEGORY_COLS = "c.id, c.slug, c.name, c.image_url, c.sort, c.is_active";
const PRODUCT_JSON = `'id', p.id, 'category_id', p.category_id, 'name', p.name, 'description', p.description,
  'image_url', p.image_url, 'base_daily_price', p.base_daily_price, 'unit_label', p.unit_label,
  'attributes', p.attributes, 'sort', p.sort, 'is_active', p.is_active`;
const VARIANT_COLS = "v.id, v.product_id, v.color, v.size_or_type, v.image_url, v.daily_price, v.total_stock, v.sort, v.is_active";
// Active variants of product p, ordered, as a JSON array.
const VARIANTS_JSON = `coalesce((select json_agg(json_build_object('id', v.id, 'product_id', v.product_id, 'color', v.color,
  'size_or_type', v.size_or_type, 'image_url', v.image_url, 'daily_price', v.daily_price, 'total_stock', v.total_stock,
  'sort', v.sort, 'is_active', v.is_active) order by v.sort) from product_variants v where v.product_id = p.id and v.is_active), '[]')`;

export async function getCategories(): Promise<Category[]> {
  const source = catalogSource();
  if (source === "demo") return demoCategories;
  if (source === "neon") return sql<Category>(`select ${CATEGORY_COLS} from categories c where c.is_active order by c.sort`);
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("*").eq("is_active", true).order("sort");
  return (data ?? []) as Category[];
}

export interface ProductWithVariants extends Product {
  variants: Variant[];
}

export async function getCategoryWithProducts(slug: string) {
  const source = catalogSource();
  if (source === "demo") {
    const category = demoCategories.find((c) => c.slug === slug);
    return category ? { category, products: demoProducts.filter((p) => p.category_id === category.id) } : null;
  }
  if (source === "neon") {
    const [category] = await sql<Category>(`select ${CATEGORY_COLS} from categories c where c.slug = $1 and c.is_active`, [slug]);
    if (!category) return null;
    const products = await sql<{ p: ProductWithVariants }>(
      `select json_build_object(${PRODUCT_JSON}, 'variants', ${VARIANTS_JSON}) as p
         from products p where p.category_id = $1 and p.is_active order by p.sort`,
      [category.id],
    );
    return { category, products: products.map((r) => r.p) };
  }
  const supabase = await createClient();
  const { data: category } = await supabase.from("categories").select("*").eq("slug", slug).eq("is_active", true).single();
  if (!category) return null;
  const { data: products } = await supabase
    .from("products")
    .select("*, variants:product_variants(*)")
    .eq("category_id", category.id)
    .eq("is_active", true)
    .order("sort");
  const list = ((products ?? []) as ProductWithVariants[]).map((p) => ({
    ...p,
    variants: p.variants.filter((v) => v.is_active).sort((a, b) => a.sort - b.sort),
  }));
  return { category: category as Category, products: list };
}

export async function getProduct(id: string) {
  const source = catalogSource();
  if (source === "demo") {
    const p = demoProducts.find((x) => x.id === id);
    return p ? { ...p, category: demoCategories.find((c) => c.id === p.category_id)! } : null;
  }
  if (source === "neon") {
    if (!UUID_RE.test(id)) return null;
    const [row] = await sql<{ p: ProductWithVariants & { category: Category } }>(
      `select json_build_object(${PRODUCT_JSON}, 'variants', ${VARIANTS_JSON},
              'category', (select row_to_json(c) from (select ${CATEGORY_COLS} from categories c where c.id = p.category_id) c)) as p
         from products p where p.id = $1 and p.is_active`,
      [id],
    );
    return row?.p ?? null;
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("*, variants:product_variants(*), category:categories(*)")
    .eq("id", id)
    .eq("is_active", true)
    .single();
  if (!data) return null;
  const p = data as ProductWithVariants & { category: Category };
  p.variants = p.variants.filter((v) => v.is_active).sort((a, b) => a.sort - b.sort);
  return p;
}

/** Available quantity per variant for the rental dates (includes the 1-day buffers). */
export async function getAvailability(variantIds: string[], start: string, end: string): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (!variantIds.length) return map;
  const source = catalogSource();
  if (source === "demo") {
    variantIds.forEach((v) => map.set(v, demoAvailable(v)));
    return map;
  }
  if (source === "neon") {
    const rows = await sql<{ variant_id: string; available: number }>(
      "select variant_id, available from get_availability($1::uuid[], $2::date, $3::date)",
      [variantIds.filter((v) => UUID_RE.test(v)), start, end],
    );
    for (const row of rows) map.set(row.variant_id, row.available);
    return map;
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_availability", {
    p_variant_ids: variantIds,
    p_start: start,
    p_end: end,
  });
  if (error) throw error;
  for (const row of data as { variant_id: string; available: number }[]) map.set(row.variant_id, row.available);
  return map;
}

export interface QuoteLine {
  variantId: string;
  productId: string;
  name: string;
  variant: string;
  imageUrl: string | null;
  kind: string | null;
  unitLabel: string;
  qty: number;
  dailyPrice: number;
  lineTotal: number;
  available: number | null;
  ok: boolean;
}

export interface Quote {
  start: string | null;
  end: string | null;
  days: number | null;
  lines: QuoteLine[];
  total: number;
  allAvailable: boolean;
}

/** Prices and availability for the cart, always computed server-side from current data. */
export async function quoteCart(cart: Cart): Promise<Quote> {
  const days = cart.start && cart.end ? billingDays(cart.start, cart.end) : null;
  if (!cart.items.length) {
    return { start: cart.start, end: cart.end, days, lines: [], total: 0, allAvailable: true };
  }
  const ids = cart.items.map((i) => i.variantId);
  let rows: (Variant & { product: Product & { category?: { slug: string } | null } })[];
  const source = catalogSource();
  if (source === "neon") {
    rows = await sql<(typeof rows)[number]>(
      `select ${VARIANT_COLS},
              json_build_object(${PRODUCT_JSON}, 'category', json_build_object('slug', c.slug)) as product
         from product_variants v
         join products p on p.id = v.product_id
         left join categories c on c.id = p.category_id
        where v.id = any($1::uuid[])`,
      [ids.filter((v) => UUID_RE.test(v))],
    );
  } else if (source === "demo") {
    rows = demoAllVariants()
      .filter((x) => ids.includes(x.v.id))
      .map((x) => ({ ...x.v, product: { ...x.p, category: demoCategories.find((c) => c.id === x.p.category_id) ?? null } }));
  } else {
    const supabase = await createClient();
    const { data } = await supabase.from("product_variants").select("*, product:products(*, category:categories(slug))").in("id", ids);
    rows = (data ?? []) as typeof rows;
  }
  const avail = cart.start && cart.end ? await getAvailability(ids, cart.start, cart.end) : null;

  const lines: QuoteLine[] = [];
  for (const item of cart.items) {
    const v = rows.find((r) => r.id === item.variantId);
    if (!v || !v.is_active || !v.product?.is_active) continue;
    const price = effectivePrice(v.product, v);
    const available = avail ? (avail.get(v.id) ?? 0) : null;
    lines.push({
      variantId: v.id,
      productId: v.product_id,
      name: v.product.name,
      variant: variantLabel(v),
      imageUrl: v.image_url ?? v.product.image_url,
      kind: v.product.category?.slug ?? null,
      unitLabel: v.product.unit_label,
      qty: item.qty,
      dailyPrice: price,
      lineTotal: days ? lineTotal(price, item.qty, days) : 0,
      available,
      ok: available === null ? true : item.qty <= available,
    });
  }
  const total = lines.reduce((s, l) => s + l.lineTotal, 0);
  return {
    start: cart.start,
    end: cart.end,
    days,
    lines,
    total: Math.round(total * 100) / 100,
    allAvailable: lines.every((l) => l.ok),
  };
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const source = catalogSource();
  if (source === "demo") return fallback;
  if (source === "neon") {
    const [row] = await sql<{ value: T }>("select value from settings where key = $1", [key]);
    return row?.value ?? fallback;
  }
  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("value").eq("key", key).single();
  return (data?.value as T) ?? fallback;
}
