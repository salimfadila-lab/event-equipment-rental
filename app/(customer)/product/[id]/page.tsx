import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckIcon } from "@/components/icons";
import { ProductPicker } from "@/components/ProductPicker";
import { RentalStrip } from "@/components/RentalStrip";
import { Container, PageHeader, ProductImage } from "@/components/ui";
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
    <main>
      <PageHeader title={product.name} subtitle={product.category.name} back={`/catalog/${product.category.slug}`} />
      <Container className="grid gap-6 py-5 md:grid-cols-2 md:gap-10 md:py-8">
        <div className="md:sticky md:top-36 md:self-start">
          <ProductImage src={product.image_url} alt={product.name} kind={product.category.slug} className="aspect-[4/3] w-full rounded-[var(--radius-card)]" />
          <ul className="mt-4 hidden gap-2 text-sm text-ink-soft md:grid">
            {["הובלה, פריקה ואיסוף כלולים במחיר", "המחיר כולל מע״מ", "הציוד מגיע נקי ומוכן לשימוש"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <CheckIcon className="h-4 w-4 text-brand" /> {t}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <Link href={`/catalog/${product.category.slug}`} className="eyebrow hover:underline">
            {product.category.name}
          </Link>
          <h1 className="mt-1 font-display text-3xl font-bold md:text-4xl">{product.name}</h1>
          {product.description && <p className="mt-3 text-ink-soft">{product.description}</p>}
          {product.attributes?.roll_size && (
            <p className="mt-2 text-sm text-muted">
              גודל גליל: <span className="font-medium text-ink">{product.attributes.roll_size}</span>
            </p>
          )}
          <div className="brand-rule my-5" />
          <RentalStrip start={cart.start} end={cart.end} returnTo={here} />
          <ProductPicker variants={variants} days={days} unitLabel={product.unit_label} datesHref={`/dates?next=${encodeURIComponent(here)}`} />
        </div>
      </Container>
    </main>
  );
}
