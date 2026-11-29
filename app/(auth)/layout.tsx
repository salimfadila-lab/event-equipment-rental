import { CheckIcon } from "@/components/icons";
import { Logo } from "@/components/SiteHeader";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-dark p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -bottom-40 -start-40 h-[480px] w-[480px] rounded-full bg-brand/25 blur-3xl" />
        <div className="[&_*]:text-white [&_.text-muted]:!text-white/60">
          <Logo />
        </div>
        <div className="relative">
          <p className="font-display text-5xl font-bold leading-tight">
            האירוע שלכם,
            <br />
            <span className="text-brand-bright">בלי כאב ראש.</span>
          </p>
          <ul className="mt-8 space-y-3 text-white/80">
            {["רואים זמינות אמיתית לפי תאריכים", "מחיר סופי — כולל הובלה, איסוף ומע״מ", "עד 12 תשלומים בתשלום מאובטח"].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand/25 text-brand-bright">
                  <CheckIcon className="h-4 w-4" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/60">השכרת ציוד לאירועים</p>
      </section>

      <section className="flex flex-col items-center justify-center p-4 py-10">
        <div className="mb-8 lg:hidden">
          <Logo />
        </div>
        <div id="main-content" tabIndex={-1} className="card w-full max-w-md p-6 outline-none md:p-8">
          {children}
        </div>
        <a href="/accessibility" className="mt-6 text-sm text-ink-soft underline underline-offset-4 hover:text-brand-deep">
          הצהרת נגישות
        </a>
      </section>
    </main>
  );
}
