"use client";

import { useActionState } from "react";
import { updateProfile } from "@/app/actions/auth";

export function ProfileForm({ fullName, phone, email }: { fullName: string; phone: string; email: string }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="space-y-3">
      <label className="block">
        <span className="label">שם מלא</span>
        <input name="full_name" defaultValue={fullName} required className="field" />
      </label>
      <label className="block">
        <span className="label">טלפון</span>
        <input name="phone" type="tel" defaultValue={phone} required dir="ltr" className="field text-right" />
      </label>
      <label className="block">
        <span className="label">דוא״ל</span>
        <input value={email} disabled dir="ltr" className="field text-right opacity-70" />
      </label>
      {state?.error && <p className="text-sm text-err">{state.error}</p>}
      {state?.message && <p className="text-sm text-ok">{state.message}</p>}
      <button className="btn-brand w-full text-base" disabled={pending}>
        שמירה
      </button>
    </form>
  );
}
