import Link from "next/link";
import { saveProduct } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin/Forms";
import { ProductFields } from "@/components/admin/ProductFields";
import { ProductImage } from "@/components/ui";
import { formatILS } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import type { Category, Product, Variant } from "@/lib/types";

export default async function AdminProductsPage() {
  const supabase = await createClient();
  const [{ data: cats }, { data: prods }] = await Promise.all([
    supabase.from("categories").select("*").order("sort"),
    supabase.from("products").select("*, variants:product_variants(id, total_stock, is_active)").order("sort"),
  ]);
  const categories = (cats ?? []) as Category[];
  const products = (prods ?? []) as (Product & { variants: Pick<Variant, "id" | "total_stock" | "is_active">[] })[];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold">מוצרים</h1>

      {categories.map((c) => {
        const list = products.filter((p) => p.category_id === c.id);
        return (
          <section key={c.id} className="card p-4">
            <h2 className="mb-3 font-display text-lg font-bold">
              {c.name} {!c.is_active && <span className="chip bg-surface-mid text-muted">מוסתרת</span>}
            </h2>
            {list.length === 0 ? (
              <p className="text-sm text-muted">אין מוצרים</p>
            ) : (
              <ul className="divide-y divide-line/50">
                {list.map((p) => (
                  <li key={p.id}>
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 py-2 hover:bg-surface-low">
                      <ProductImage src={p.image_url} alt={p.name} className="h-12 w-12 shrink-0 rounded-md" />
                      <span className="flex-1">
                        <span className="font-medium">{p.name}</span>
                        <span className="block text-xs text-muted">
                          {p.variants.length} וריאציות · מלאי כולל {p.variants.reduce((s, v) => s + v.total_stock, 0)}
                        </span>
                      </span>
                      <span className="text-sm font-semibold text-brand-deep">{formatILS(Number(p.base_daily_price))} ליום</span>
                      {!p.is_active && <span className="chip bg-surface-mid text-muted">מוסתר</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}

      <section className="card p-4">
        <h2 className="mb-3 font-display text-lg font-bold">הוספת מוצר חדש</h2>
        {categories.length === 0 ? (
          <p className="text-sm text-muted">
            יש ליצור קודם <Link href="/admin/categories" className="text-brand-deep">קטגוריה</Link>.
          </p>
        ) : (
          <AdminForm action={saveProduct} submitLabel="הוספת מוצר">
            <ProductFields categories={categories} />
          </AdminForm>
        )}
      </section>
    </div>
  );
}
