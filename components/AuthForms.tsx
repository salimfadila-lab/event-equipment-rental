"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, register } from "@/app/actions/auth";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="label">דוא״ל</span>
        <input type="email" name="email" required autoComplete="email" dir="ltr" className="field text-right" />
      </label>
      <label className="block">
        <span className="label">סיסמה</span>
        <input type="password" name="password" required autoComplete="current-password" dir="ltr" className="field text-right" />
      </label>
      {state?.error && <p role="alert" className="rounded-xl bg-err-soft px-3 py-2 text-sm text-err">{state.error}</p>}
      <button className="btn-brand w-full text-base" disabled={pending}>
        {pending ? "מתחבר…" : "התחברות"}
      </button>
      <p className="text-center text-sm text-ink-soft">
        אין לכם חשבון?{" "}
        <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-medium text-brand-deep">
          הרשמה
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(register, undefined);
  if (state?.message) {
    return <p className="rounded-lg bg-ok-soft p-4 text-ok">{state.message}</p>;
  }
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="label">שם מלא</span>
        <input name="full_name" required autoComplete="name" className="field" />
      </label>
      <label className="block">
        <span className="label">טלפון</span>
        <input type="tel" name="phone" required autoComplete="tel" dir="ltr" className="field text-right" placeholder="050-1234567" />
      </label>
      <label className="block">
        <span className="label">דוא״ל</span>
        <input type="email" name="email" required autoComplete="email" dir="ltr" className="field text-right" />
      </label>
      <label className="block">
        <span className="label">סיסמה (8 תווים לפחות)</span>
        <input type="password" name="password" required minLength={8} autoComplete="new-password" dir="ltr" className="field text-right" />
      </label>
      {state?.error && <p role="alert" className="rounded-xl bg-err-soft px-3 py-2 text-sm text-err">{state.error}</p>}
      <button className="btn-brand w-full text-base" disabled={pending}>
        {pending ? "נרשם…" : "יצירת חשבון"}
      </button>
      <p className="text-center text-sm text-ink-soft">
        כבר רשומים?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium text-brand-deep">
          התחברות
        </Link>
      </p>
    </form>
  );
}
