import { DateRangeForm } from "@/components/DateRangeForm";
import { FlowSteps } from "@/components/FlowSteps";
import { CalendarIcon, InfoIcon } from "@/components/icons";
import { Container, PageHeader } from "@/components/ui";
import { readCart } from "@/lib/cart";
import { addDays, todayIso } from "@/lib/pricing";

export const metadata = { title: "תאריכי השכרה" };

export default async function DatesPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const cart = await readCart();
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/catalog";
  return (
    <main>
      <PageHeader title="תאריכי השכרה" back={safeNext} />
      <Container className="max-w-xl space-y-5 py-5">
        <FlowSteps current={0} />
        <div className="card p-5 md:p-7">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-dark text-brand-bright">
              <CalendarIcon />
            </span>
            <div>
              <h2 className="font-display text-2xl font-bold">מתי האירוע?</h2>
              <p className="text-sm text-muted">נציג רק ציוד שזמין בתאריכים שתבחרו</p>
            </div>
          </div>
          <DateRangeForm start={cart.start} end={cart.end} minDate={addDays(todayIso(), 1)} next={safeNext} submitLabel="שמירת תאריכים" />
        </div>
        {cart.items.length > 0 && (
          <p className="flex items-start gap-2 text-sm text-ink-soft">
            <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            שינוי התאריכים יחשב מחדש את המחיר והזמינות של כל הפריטים בסל.
          </p>
        )}
      </Container>
    </main>
  );
}
