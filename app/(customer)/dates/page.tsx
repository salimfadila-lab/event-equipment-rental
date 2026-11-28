import { DateRangeForm } from "@/components/DateRangeForm";
import { PageHeader } from "@/components/ui";
import { readCart } from "@/lib/cart";
import { addDays, todayIso } from "@/lib/pricing";

export default async function DatesPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const cart = await readCart();
  const safeNext = next && next.startsWith("/") ? next : "/catalog";
  return (
    <main>
      <PageHeader title="תאריכי השכרה" back={safeNext} />
      <div className="card m-4 p-5">
        <p className="mb-4 text-sm text-ink-soft">
          הציוד מגיע אליכם לפני תחילת ההשכרה ונאסף אחריה. שינוי התאריכים יחשב מחדש את המחיר והזמינות של כל הסל.
        </p>
        <DateRangeForm start={cart.start} end={cart.end} minDate={addDays(todayIso(), 1)} next={safeNext} submitLabel="שמירת תאריכים" />
      </div>
    </main>
  );
}
