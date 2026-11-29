"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center p-6 text-center">
      <p className="eyebrow">משהו השתבש</p>
      <h1 className="mt-2 font-display text-3xl font-bold">לא הצלחנו לטעון את העמוד</h1>
      <p className="mt-3 text-ink-soft">ייתכן שמדובר בתקלה זמנית. הסל שלכם נשמר.</p>
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={reset} className="btn-brand">
          נסו שוב
        </button>
        <Link href="/" className="btn-ghost">
          לדף הבית
        </Link>
      </div>
    </main>
  );
}
