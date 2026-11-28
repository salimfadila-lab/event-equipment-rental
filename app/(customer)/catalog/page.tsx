import Link from "next/link";
import { ArrowLeft } from "@/components/icons";
import { RentalStrip } from "@/components/RentalStrip";
import { PageHeader, ProductImage, SetupNotice } from "@/components/ui";
import { readCart } from "@/lib/cart";
import { getCategories, isConfigured } from "@/lib/catalog";

export default async function CatalogPage() {
  const [cart, categories] = await Promise.all([readCart(), getCategories()]);
  return (
    <main>
      <PageHeader title="קטלוג" />
      {!isConfigured() && <SetupNotice />}
      <RentalStrip start={cart.start} end={cart.end} returnTo="/catalog" />
      <ul className="space-y-3 p-4">
        {categories.map((c) => (
          <li key={c.id}>
            <Link href={`/catalog/${c.slug}`} className="card flex items-center gap-4 overflow-hidden">
              <ProductImage src={c.image_url} alt={c.name} className="h-20 w-24 shrink-0" />
              <span className="flex-1 text-lg font-semibold">{c.name}</span>
              <ArrowLeft className="me-4 h-5 w-5 text-gold" />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
