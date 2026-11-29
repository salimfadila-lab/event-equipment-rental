import Link from "next/link";
import { ArrowLeft } from "@/components/icons";
import { RentalStrip } from "@/components/RentalStrip";
import { Container, PageHeader, ProductImage } from "@/components/ui";
import { readCart } from "@/lib/cart";
import { getCategories } from "@/lib/catalog";

export const metadata = { title: "קטלוג" };

export default async function CatalogPage() {
  const [cart, categories] = await Promise.all([readCart(), getCategories()]);
  return (
    <main>
      <PageHeader title="קטלוג הציוד" subtitle="בחרו קטגוריה" />
      <Container className="space-y-5 py-5">
        <RentalStrip start={cart.start} end={cart.end} returnTo="/catalog" />
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <li key={c.id}>
              <Link href={`/catalog/${c.slug}`} className="card card-hover group flex items-center gap-4 overflow-hidden p-2 pe-4">
                <ProductImage src={c.image_url} alt={c.name} kind={c.slug} className="h-20 w-24 shrink-0 rounded-xl" />
                <span className="flex-1 font-display text-xl font-bold">{c.name}</span>
                <ArrowLeft className="h-5 w-5 text-brand transition group-hover:-translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </main>
  );
}
