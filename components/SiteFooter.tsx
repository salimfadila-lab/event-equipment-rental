import Link from "next/link";
import { CardIcon, TruckIcon } from "@/components/icons";

export function SiteFooter() {
  return (
    <footer className="mt-16 bg-dark text-white/80 max-md:mb-16">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3 md:px-6">
        <div>
          <p className="font-display text-xl font-bold text-white">השכרת ציוד לאירועים</p>
          <p className="mt-2 text-sm text-white/60">השכרת ציוד לאירועים עם הובלה, פריקה ואיסוף עד מקום האירוע.</p>
        </div>
        <ul className="space-y-2 text-sm">
          <li className="flex items-center gap-2">
            <TruckIcon className="h-4 w-4 text-brand-bright" /> הובלה ואיסוף כלולים במחיר
          </li>
          <li className="flex items-center gap-2">
            <CardIcon className="h-4 w-4 text-brand-bright" /> תשלום מאובטח, עד 12 תשלומים
          </li>
        </ul>
        <nav className="flex flex-col gap-2 text-sm">
          <Link href="/catalog" className="hover:text-white">
            קטלוג הציוד
          </Link>
          <Link href="/account/orders" className="hover:text-white">
            ההזמנות שלי
          </Link>
          <Link href="/account" className="hover:text-white">
            החשבון שלי
          </Link>
          <Link href="/accessibility" className="font-semibold text-white underline underline-offset-4 hover:text-brand-bright">
            הצהרת נגישות
          </Link>
        </nav>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">כל המחירים כוללים מע״מ, הובלה ואיסוף</div>
    </footer>
  );
}
