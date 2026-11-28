import Link from "next/link";
import { DateRangeForm } from "@/components/DateRangeForm";
import { ArrowLeft, CalendarIcon, CardIcon, SparkIcon, TruckIcon, UserIcon } from "@/components/icons";
import { ProductImage, SetupNotice } from "@/components/ui";
import { readCart } from "@/lib/cart";
import { getCategories, isConfigured } from "@/lib/catalog";
import { addDays, billingDays, todayIso } from "@/lib/pricing";

export default async function HomePage() {
  const [cart, categories] = await Promise.all([readCart(), getCategories()]);
  const minDate = addDays(todayIso(), 1);

  return (
    <main>
      <header className="flex items-center justify-between px-4 pt-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-deep text-white">
            <SparkIcon className="h-5 w-5" />
          </span>
          <div>
            <p className="eyebrow">השכרת ציוד לאירועים</p>
            <p className="text-lg font-bold leading-tight">ברוכים הבאים</p>
          </div>
        </div>
        <Link href="/account" className="rounded-full p-2 text-ink-soft hover:bg-surface-mid" aria-label="חשבון">
          <UserIcon className="h-6 w-6" />
        </Link>
      </header>

      {!isConfigured() && <SetupNotice />}

      <section className="px-4 pt-6">
        <span className="chip bg-gold-tint px-3 py-1 text-gold-deep">
          <SparkIcon className="h-4 w-4" /> השכרת ציוד פרימיום
        </span>
        <h1 className="mt-3 text-3xl font-bold leading-tight">
          כל הציוד לאירוע שלך — <span className="text-gold">עד הבית</span>
        </h1>
        <p className="mt-2 text-ink-soft">
          אספקה ישירה עד מקום האירוע, פריקה מקצועית ואיסוף בסיום. חוויית אירוח שלמה ללא מאמץ.
        </p>
      </section>

      <section className="card relative mx-4 mt-6 overflow-hidden p-5">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-gold via-gold-soft to-transparent" />
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-mid text-gold-deep">
            <CalendarIcon />
          </span>
          <div>
            <h2 className="text-xl font-bold">מתי האירוע?</h2>
            <p className="text-sm text-muted">בדקו זמינות מלאי אונליין בלחיצה</p>
          </div>
          {cart.start && cart.end && (
            <span className="chip ms-auto bg-ok-soft text-ok">{billingDays(cart.start, cart.end)} ימי השכרה</span>
          )}
        </div>
        <DateRangeForm start={cart.start} end={cart.end} minDate={minDate} />
      </section>

      <section className="mt-5 flex gap-3 overflow-x-auto px-4 pb-1">
        {[
          { Icon: TruckIcon, t: "הובלה ואיסוף כלולים", s: "פריקה עד מקום האירוע" },
          { Icon: CardIcon, t: "עד 12 תשלומים", s: "סליקה מהירה ומאובטחת" },
        ].map(({ Icon, t, s }) => (
          <div key={t} className="card flex min-w-56 flex-1 items-center gap-3 p-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-tint text-gold-deep">
              <Icon />
            </span>
            <div>
              <p className="text-sm font-semibold">{t}</p>
              <p className="text-xs text-muted">{s}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="px-4 pt-8">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-xl font-bold">קטגוריות</h2>
          <Link href="/catalog" className="flex items-center gap-1 text-sm text-gold-deep">
            לכל הקטלוג <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {categories.map((c) => (
            <Link key={c.id} href={`/catalog/${c.slug}`} className="card group relative overflow-hidden">
              <ProductImage src={c.image_url} alt={c.name} className="aspect-[4/3] w-full transition group-hover:scale-105" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-10">
                <p className="text-lg font-bold text-white">{c.name}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-4 mt-8 rounded-[var(--radius-card)] bg-dark p-5 text-white">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gold">
            <TruckIcon className="h-6 w-6" />
          </span>
          <div>
            <p className="eyebrow text-gold-soft">שירות מלא</p>
            <p className="font-bold">משאית הובלה ייעודית</p>
            <p className="text-sm text-white/70">אנחנו מביאים, פורקים ואוספים בסיום — בלי כאב ראש.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
