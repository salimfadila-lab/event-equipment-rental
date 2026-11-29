import "server-only";
import type { Cart } from "@/lib/cart";
import { getAvailability, getCategories, getCategoryWithProducts, quoteCart } from "@/lib/catalog";
import { billingDays, formatRangeHe, todayIso, validateRentalDates } from "@/lib/pricing";
import { effectivePrice, variantLabel } from "@/lib/types";

/**
 * Server-side logic behind the voice agent's tools. Every price and availability
 * figure the agent says comes from here (the same code the website uses), never from the model.
 */

export interface CatalogItem {
  variant_id: string;
  product: string;
  option: string;
  category: string;
  daily_price_ils: number;
  unit: string;
}

export async function catalogSummary(): Promise<{ categories: { slug: string; name: string }[]; items: CatalogItem[] }> {
  const categories = await getCategories();
  const items: CatalogItem[] = [];
  for (const c of categories) {
    const data = await getCategoryWithProducts(c.slug);
    for (const p of data?.products ?? []) {
      for (const v of p.variants) {
        items.push({
          variant_id: v.id,
          product: p.name,
          option: variantLabel(v),
          category: c.name,
          daily_price_ils: effectivePrice(p, v),
          unit: p.unit_label,
        });
      }
    }
  }
  return { categories: categories.map((c) => ({ slug: c.slug, name: c.name })), items };
}

export type DatesResult = { ok: true; start: string; end: string; billing_days: number; label: string } | { ok: false; error: string };

export function checkDates(start: string, end: string, today = todayIso()): DatesResult {
  const err = validateRentalDates(start, end, today);
  if (err) return { ok: false, error: err };
  return { ok: true, start, end, billing_days: billingDays(start, end), label: formatRangeHe(start, end) };
}

export async function availabilityFor(variantIds: string[], start: string, end: string) {
  const dates = checkDates(start, end);
  if (!dates.ok) return dates;
  const { items } = await catalogSummary();
  const known = variantIds.filter((id) => items.some((i) => i.variant_id === id));
  if (!known.length) return { ok: false as const, error: "לא נמצאו מוצרים מתאימים בקטלוג" };
  const avail = await getAvailability(known, start, end);
  return {
    ok: true as const,
    billing_days: dates.billing_days,
    dates: dates.label,
    items: known.map((id) => {
      const it = items.find((i) => i.variant_id === id)!;
      return { variant_id: id, product: it.product, option: it.option, available: avail.get(id) ?? 0, daily_price_ils: it.daily_price_ils };
    }),
  };
}

/** Cart contents with server-computed prices, in a shape the model can read aloud. */
export async function cartSummary(cart: Cart) {
  const q = await quoteCart(cart);
  return {
    dates: q.start && q.end ? formatRangeHe(q.start, q.end) : null,
    billing_days: q.days,
    lines: q.lines.map((l) => ({
      variant_id: l.variantId,
      product: l.name,
      option: l.variant,
      qty: l.qty,
      daily_price_ils: l.dailyPrice,
      line_total_ils: l.lineTotal,
      available: l.available,
      enough_stock: l.ok,
    })),
    total_ils: q.total,
    ready_for_checkout: q.lines.length > 0 && q.days !== null && q.allAvailable,
    note: "המחיר כולל הובלה, איסוף ומע״מ",
  };
}
