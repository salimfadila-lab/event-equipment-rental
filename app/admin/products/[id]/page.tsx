import Link from "next/link";
import { notFound } from "next/navigation";
import { saveProduct, saveVariant } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin/Forms";
import { ProductFields } from "@/components/admin/ProductFields";
import { VariantFields } from "@/components/admin/VariantFields";
import { ProductImage } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import type { Category, Product, Variant } from "@/lib/types";

export default async function AdminProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: product }, { data: cats }, { data: vars }] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).single(),
    supabase.from("categories").select("*").order("sort"),
    supabase.from("product_variants").select("*").eq("product_id", id).order("sort").order("created_at"),
  ]);
  if (!product) notFound();
  const p = product as Product;
  const variants = (vars ?? []) as Variant[];

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/products" className="text-sm text-brand-deep">
          → מוצרים
        </Link>
        <h1 className="font-display text-3xl font-bold">{p.name}</h1>
      </div>

      <section className="card p-4">
        <div className="mb-4 flex items-center gap-4">
          <ProductImage src={p.image_url} alt={p.name} className="h-24 w-24 rounded-lg" />
          <p className="text-sm text-muted">שינוי מחיר חל על הזמנות חדשות בלבד. הזמנות קיימות שומרות את המחיר שהיה בזמן ההזמנה.</p>
        </div>
        <AdminForm action={saveProduct}>
          <ProductFields categories={(cats ?? []) as Category[]} product={p} />
        </AdminForm>
      </section>

      <section className="card p-4">
        <h2 className="mb-1 font-semibold">וריאציות (צבע / סוג / גודל) ומלאי</h2>
        <p className="mb-4 text-xs text-muted">
          לכל וריאציה מלאי משלה. מחיר מיוחד ריק = מחיר המוצר. לא ניתן להקטין מלאי מתחת לכמות שכבר הוקצתה להזמנות עתידיות.
        </p>
        <ul className="space-y-3">
          {variants.map((v) => (
            <li key={v.id} className="rounded-lg border border-line/60 p-3">
              <AdminForm action={saveVariant} inline>
                <VariantFields productId={p.id} variant={v} />
              </AdminForm>
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-lg border border-dashed border-brand p-3">
          <p className="mb-2 text-sm font-medium">הוספת וריאציה</p>
          <AdminForm action={saveVariant} inline submitLabel="הוספה">
            <VariantFields productId={p.id} />
          </AdminForm>
        </div>
      </section>
    </div>
  );
}
