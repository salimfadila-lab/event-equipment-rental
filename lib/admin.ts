import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Order, Product, Variant } from "@/lib/types";
import { variantLabel } from "@/lib/types";

export type AdminOrder = Order & { customer: { full_name: string; phone: string; email: string } | null };

export const ORDER_SELECT = "*, customer:profiles(full_name, phone, email)";

/** Paid orders plus pending ones that still hold stock (hide abandoned checkouts). */
export function visibleOrdersFilter() {
  return "payment_status.eq.paid,order_status.eq.cancelled,hold_expires_at.gt." + new Date().toISOString();
}

export interface VariantRow {
  id: string;
  label: string;
  productName: string;
  productId: string;
  total: number;
}

export async function getAllVariants(): Promise<VariantRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("product_variants")
    .select("*, product:products(id, name, sort, category:categories(sort))")
    .order("sort");
  type Row = Variant & { product: Product & { category: { sort: number } } };
  return ((data ?? []) as Row[])
    .sort(
      (a, b) =>
        a.product.category.sort - b.product.category.sort || a.product.sort - b.product.sort || a.product.name.localeCompare(b.product.name, "he"),
    )
    .map((v) => ({
      id: v.id,
      label: variantLabel(v),
      productName: v.product.name,
      productId: v.product.id,
      total: v.total_stock,
    }));
}
