import { notFound } from "next/navigation";
import { ProductPicker } from "@/components/ProductPicker";
import { RentalStrip } from "@/components/RentalStrip";
import { PageHeader, ProductImage } from "@/components/ui";
import { readCart } from "@/lib/cart";
import { getAvailability, getProduct } from "@/lib/catalog";
import { billingDays } from "@/lib/pricing";
import { effectivePrice, variantLabel } from "@/lib/types";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [cart, product] = await Promise.all([readCart(), getProduct(id)]);
  if (!product) notFound();

  const hasDates = Boolean(cart.start && cart.end);
  const avail = hasDates ? await getAvailability(product.variants.map((v) => v.id), cart.start!, cart.end!) : null;
  const days = hasDates ? billingDays(cart.start!, cart.end!) : null;
  const here = `/product/${id}`;

  const variants = product.variants.map((v) => ({
    id: v.id,
    label: variantLabel(v) || product.name,
    color: v.color,
    price: effectivePrice(product, v),
    available: avail ? (avail.get(v.id) ?? 0) : null,
    inCart: cart.items.find((i) => i.variantId === v.id)?.qty ?? 0,
  }));

  return (
    <main className="pb-0">
      <PageHeader title={product.name} back={`/catalog/${product.category.slug}`} />
      <ProductImage src={product.image_url} alt={product.name} className="aspect-[4/3] w-full" />
      <section className="px-4 pt-4">
        <p className="eyebrow">{product.category.name}</p>
        <h1 className="mt-1 text-2xl font-bold">{product.name}</h1>
        {product.description && <p className="mt-2 text-ink-soft">{product.description}</p>}
        {product.attributes?.roll_size && (
          <p className="mt-1 text-sm text-muted">גודל גליל: {product.attributes.roll_size}</p>
        )}
      </section>
      <RentalStrip start={cart.start} end={cart.end} returnTo={here} />
      <ProductPicker variants={variants} days={days} unitLabel={product.unit_label} datesHref={`/dates?next=${encodeURIComponent(here)}`} />
    </main>
  );
}
