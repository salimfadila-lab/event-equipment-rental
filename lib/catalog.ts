import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Category, Product, Variant } from "@/lib/types";
import { effectivePrice, variantLabel } from "@/lib/types";
import { billingDays, lineTotal } from "@/lib/pricing";
import type { Cart } from "@/lib/cart";
import { demoAllVariants, demoAvailable, demoCategories, demoProducts } from "@/lib/demo";

/** True when no database is connected: screens use the preview catalog in lib/demo.ts. */
export function isDemo() {
  return !isConfigured();
}

export function isConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export async function getCategories(): Promise<Category[]> {
  if (isDemo()) return demoCategories;
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("*").eq("is_active", true).order("sort");
  return (data ?? []) as Category[];
}

export interface ProductWithVariants extends Product {
  variants: Variant[];
}

export async function getCategoryWithProducts(slug: string) {
  if (isDemo()) {
    const category = demoCategories.find((c) => c.slug === slug);
    return category ? { category, products: demoProducts.filter((p) => p.category_id === category.id) } : null;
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
  if (isDemo()) {
    const p = demoProducts.find((x) => x.id === id);
    return p ? { ...p, category: demoCategories.find((c) => c.id === p.category_id)! } : null;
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
  if (isDemo()) {
    variantIds.forEach((v) => map.set(v, demoAvailable(v)));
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
  if (isDemo()) {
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
  if (!isConfigured()) return fallback;
  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("value").eq("key", key).single();
  return (data?.value as T) ?? fallback;
}
