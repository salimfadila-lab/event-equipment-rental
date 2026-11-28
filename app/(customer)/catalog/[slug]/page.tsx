import Link from "next/link";
import { notFound } from "next/navigation";
import { RentalStrip } from "@/components/RentalStrip";
import { AvailabilityBadge, PageHeader, ProductImage, Swatch } from "@/components/ui";
import { readCart } from "@/lib/cart";
import { getAvailability, getCategoryWithProducts } from "@/lib/catalog";
import { formatILS } from "@/lib/pricing";
import { effectivePrice, variantLabel } from "@/lib/types";

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [cart, data] = await Promise.all([readCart(), getCategoryWithProducts(slug)]);
  if (!data) notFound();

  const ids = data.products.flatMap((p) => p.variants.map((v) => v.id));
  const avail = cart.start && cart.end ? await getAvailability(ids, cart.start, cart.end) : null;

  return (
    <main>
      <PageHeader title={data.category.name} back="/catalog" />
      <RentalStrip start={cart.start} end={cart.end} returnTo={`/catalog/${slug}`} />
      <ul className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
        {data.products.map((p) => {
          const prices = p.variants.map((v) => effectivePrice(p, v));
          const minPrice = prices.length ? Math.min(...prices) : Number(p.base_daily_price);
          const totalAvail = avail ? p.variants.reduce((s, v) => s + (avail.get(v.id) ?? 0), 0) : null;
          return (
            <li key={p.id}>
              <Link href={`/product/${p.id}`} className="card block overflow-hidden">
                <ProductImage src={p.image_url} alt={p.name} className="aspect-[16/10] w-full" />
                <div className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold">{p.name}</h2>
                    <AvailabilityBadge available={totalAvail} />
                  </div>
                  <p className="text-sm">
                    <span className="font-bold text-gold-deep">{formatILS(minPrice)}</span>
                    <span className="text-muted"> / {p.unit_label} ליום</span>
                  </p>
                  {p.variants.length > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      {p.variants.map((v) => (
                        <span key={v.id} className="chip border border-line bg-surface-low text-ink-soft">
                          <Swatch color={v.color} />
                          {variantLabel(v)}
                          {avail && <span className="text-muted">({avail.get(v.id) ?? 0})</span>}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
