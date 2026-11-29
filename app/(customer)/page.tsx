import Link from "next/link";
import { CategoryArt } from "@/components/CategoryArt";
import { DateRangeForm } from "@/components/DateRangeForm";
import { ArrowLeft, BagIcon, CalendarIcon, CardIcon, CheckIcon, SparkIcon, TruckIcon } from "@/components/icons";
import { MobileTopBar } from "@/components/SiteHeader";
import { Container, SectionTitle } from "@/components/ui";
import { cartCount, readCart } from "@/lib/cart";
import { getCategories } from "@/lib/catalog";
import { addDays, billingDays, formatRangeHe, todayIso } from "@/lib/pricing";

const STEPS = [
  { Icon: CalendarIcon, t: "בוחרים תאריכים", s: "רואים מיד מה זמין לתקופה שלכם" },
  { Icon: BagIcon, t: "מרכיבים הזמנה", s: "צבעים, גדלים וכמויות — המחיר מחושב אוטומטית" },
  { Icon: CardIcon, t: "משלמים אונליין", s: "תשלום מאובטח, עד 12 תשלומים" },
  { Icon: TruckIcon, t: "אנחנו מביאים", s: "מובילים, פורקים ואוספים בסיום" },
];

export default async function HomePage() {
  const [cart, categories] = await Promise.all([readCart(), getCategories()]);
  const minDate = addDays(todayIso(), 1);
  const hasDates = Boolean(cart.start && cart.end);

  return (
    <main>
      <MobileTopBar cartCount={cartCount(cart)} />

      {/* hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-40 start-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(217, 160, 168,0.28),transparent)] rtl:translate-x-1/2" />
        <Container className="relative grid items-center gap-8 pb-10 pt-6 md:grid-cols-[1.1fr_1fr] md:gap-12 md:pb-16 md:pt-14">
          <div className="animate-rise">
            <span className="chip bg-brand-tint px-3 py-1.5 text-brand-deep">
              <SparkIcon className="h-4 w-4" /> השכרת ציוד פרימיום לאירועים
            </span>
            <h1 className="mt-4 font-display text-[2.6rem] font-bold leading-[1.1] md:text-6xl">
              כל הציוד לאירוע שלכם,
              <br />
              <span className="bg-gradient-to-l from-brand-deep to-brand bg-clip-text text-transparent">עד מקום האירוע.</span>
            </h1>
            <p className="mt-4 max-w-md text-lg text-ink-soft">
              כיסאות, שולחנות, דשא, מפות וקשתות — בוחרים אונליין, ואנחנו מביאים, פורקים ואוספים בסיום.
            </p>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">
              {["הובלה ואיסוף כלולים", "זמינות בזמן אמת", "עד 12 תשלומים"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <CheckIcon className="h-4 w-4 text-brand" /> {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="card relative overflow-hidden p-5 shadow-[var(--shadow-lift)] md:p-7 animate-rise [animation-delay:80ms]">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-brand-deep via-brand-bright to-brand-soft" />
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-dark text-brand-bright">
                <CalendarIcon />
              </span>
              <div className="flex-1">
                <h2 className="font-display text-2xl font-bold">מתי האירוע?</h2>
                <p className="text-sm text-muted">
                  {hasDates ? `נבחר: ${formatRangeHe(cart.start!, cart.end!)}` : "נבדוק עבורכם זמינות מלאי לתאריכים"}
                </p>
              </div>
              {hasDates && <span className="chip bg-ok-soft text-ok">{billingDays(cart.start!, cart.end!)} ימים</span>}
            </div>
            <DateRangeForm start={cart.start} end={cart.end} minDate={minDate} />
          </div>
        </Container>
      </section>

      {/* categories */}
      <Container className="pt-4">
        <SectionTitle
          eyebrow="הקטלוג שלנו"
          title="מה תרצו להזמין?"
          action={
            <Link href="/catalog" className="flex items-center gap-1 text-sm font-medium text-brand-deep hover:underline">
              לכל הקטלוג <ArrowLeft className="h-4 w-4" />
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
          {categories.map((c, i) => (
            <Link
              key={c.id}
              href={`/catalog/${c.slug}`}
              className="card card-hover group relative overflow-hidden animate-rise"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              {c.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.image_url} alt={c.name} className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" />
              ) : (
                <CategoryArt kind={c.slug} label={c.name} className="aspect-[4/3] w-full transition duration-500 group-hover:scale-105" />
              )}
              <div className="flex items-center justify-between gap-2 p-3 md:p-4">
                <p className="font-display text-lg font-bold md:text-xl">{c.name}</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-mid text-brand-deep transition group-hover:bg-brand group-hover:text-white">
                  <ArrowLeft className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </Container>

      {/* how it works */}
      <Container className="pt-14">
        <SectionTitle eyebrow="פשוט וברור" title="איך זה עובד" />
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ Icon, t, s }, i) => (
            <li key={t} className="card flex items-start gap-3 p-4">
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand-deep">
                <Icon />
                <span className="absolute -top-1.5 -start-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-dark text-[10px] font-bold text-white">
                  {i + 1}
                </span>
              </span>
              <div>
                <p className="font-semibold">{t}</p>
                <p className="text-sm text-muted">{s}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>

      {/* service band */}
      <Container className="pt-14">
        <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-dark p-6 text-white md:p-10">
          <div className="pointer-events-none absolute -bottom-24 -start-24 h-72 w-72 rounded-full bg-brand/25 blur-3xl" />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-bright to-brand-deep">
              <TruckIcon className="h-7 w-7" />
            </span>
            <div className="flex-1">
              <p className="eyebrow text-brand-bright">שירות מלא</p>
              <p className="mt-1 font-display text-2xl font-bold md:text-3xl">משאית ייעודית עד מקום האירוע</p>
              <p className="mt-2 max-w-xl text-white/70">אנחנו מביאים, פורקים ואוספים בתום תקופת ההשכרה. המחיר שאתם רואים הוא המחיר הסופי — כולל הובלה, איסוף ומע״מ.</p>
            </div>
            <Link href="/catalog" className="btn-brand shrink-0">
              להתחלת הזמנה <ArrowLeft />
            </Link>
          </div>
        </div>
      </Container>
    </main>
  );
}
