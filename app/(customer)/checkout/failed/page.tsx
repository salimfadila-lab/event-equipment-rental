import Link from "next/link";
import { InfoIcon } from "@/components/icons";

const REASONS: Record<string, string> = {
  stock: "בזמן התשלום חלק מהציוד כבר הוזמן על ידי לקוח אחר. לא בוצע חיוב סופי. נא לעדכן את הסל ולנסות שוב.",
  amount: "סכום התשלום לא תאם את סכום ההזמנה. לא בוצע חיוב.",
  invalid: "לא ניתן היה לאמת את תשובת מערכת התשלום.",
};

export default async function FailedPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  return (
    <main className="mx-auto max-w-lg p-4 pt-10 md:pt-16">
      <div className="card space-y-5 p-6 text-center md:p-10 animate-rise">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-err-soft text-err">
          <InfoIcon className="h-9 w-9" />
        </span>
        <h1 className="font-display text-3xl font-bold">התשלום לא הושלם</h1>
        <p className="text-ink-soft">{(reason && REASONS[reason]) || "התשלום נדחה או בוטל. ההזמנה לא אושרה והסל שלכם נשמר."}</p>
        <div className="grid gap-2">
          <Link href="/cart" className="btn-brand">
            חזרה לסל ונסיון נוסף
          </Link>
          <Link href="/" className="btn-ghost">
            לדף הבית
          </Link>
        </div>
      </div>
    </main>
  );
}
