import Link from "next/link";
import { notFound } from "next/navigation";
import { FlowSteps } from "@/components/FlowSteps";
import { RentalStrip } from "@/components/RentalStrip";
import { AvailabilityBadge, Container, EmptyState, PageHeader, ProductImage, Swatch } from "@/components/ui";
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
      <PageHeader title={data.category.name} subtitle={`${data.products.length} מוצרים`} back="/catalog" />
      <Container className="space-y-5 py-5">
        <FlowSteps current={cart.start ? 1 : 0} />
        <RentalStrip start={cart.start} end={cart.end} returnTo={`/catalog/${slug}`} />

        {data.products.length === 0 ? (
          <EmptyState title="אין מוצרים בקטגוריה" text="נסו קטגוריה אחרת" />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.products.map((p) => {
              const prices = p.variants.map((v) => effectivePrice(p, v));
              const minPrice = prices.length ? Math.min(...prices) : Number(p.base_daily_price);
              const samePrice = prices.every((x) => x === minPrice);
              const totalAvail = avail ? p.variants.reduce((s, v) => s + (avail.get(v.id) ?? 0), 0) : null;
              return (
                <li key={p.id}>
                  <Link href={`/product/${p.id}`} className="card card-hover group flex h-full flex-col overflow-hidden">
                    <div className="relative">
                      <ProductImage src={p.image_url} alt={p.name} kind={slug} className="aspect-[16/11] w-full" />
                      {avail && (
                        <span className="absolute top-3 start-3">
                          <AvailabilityBadge available={totalAvail} />
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <div>
                        <h2 className="font-display text-xl font-bold">{p.name}</h2>
                        {p.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{p.description}</p>}
                      </div>
                      {p.variants.length > 1 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {p.variants.map((v) =>
                            v.color ? (
                              <span key={v.id} title={variantLabel(v)}>
                                <Swatch color={v.color} size="md" />
                              </span>
                            ) : (
                              <span key={v.id} className="chip border border-line bg-surface-low text-ink-soft">
                                {variantLabel(v)}
                              </span>
                            ),
                          )}
                        </div>
                      )}
                      <div className="mt-auto flex items-end justify-between border-t border-line/60 pt-3">
                        <p>
                          {!samePrice && <span className="text-xs text-muted">החל מ־</span>}
                          <span className="text-xl font-bold text-brand-deep">{formatILS(minPrice)}</span>
                          <span className="text-sm text-muted"> ל{p.unit_label} ליום</span>
                        </p>
                        <span className="text-sm font-medium text-ink-soft transition group-hover:text-brand-deep">לבחירה ←</span>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Container>
    </main>
  );
}
