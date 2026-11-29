"use client";

import { useEffect, useState } from "react";
import { A11Y_DEFAULT, A11Y_PREFS, A11Y_STORAGE_KEY, a11yClasses, parseA11y, type A11yState } from "@/lib/accessibility";

const ALL_CLASSES = [...A11Y_PREFS.textSize.classes.filter(Boolean), A11Y_PREFS.contrast.class, A11Y_PREFS.links.class, A11Y_PREFS.motion.class];

function apply(s: A11yState) {
  const html = document.documentElement;
  html.classList.remove(...ALL_CLASSES);
  html.classList.add(...a11yClasses(s));
  try {
    localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(s));
  } catch {
    // storage unavailable (private mode) — preferences still apply for this visit
  }
}

/** Display adjustments a visitor can switch on; saved in this browser only. */
export function AccessibilityControls() {
  const [s, setS] = useState<A11yState>(A11Y_DEFAULT);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(A11Y_STORAGE_KEY);
    } catch {}
    setS(parseA11y(saved));
  }, []);

  const update = (next: A11yState) => {
    setS(next);
    apply(next);
  };

  const toggle = (k: "contrast" | "links" | "motion") => (
    <button
      key={k}
      type="button"
      role="switch"
      aria-checked={s[k]}
      onClick={() => update({ ...s, [k]: !s[k] })}
      className={`flex min-h-12 items-center justify-between gap-3 rounded-xl border px-4 text-start transition ${
        s[k] ? "border-brand bg-brand-tint font-semibold" : "border-line bg-surface hover:border-line-strong"
      }`}
    >
      {A11Y_PREFS[k].label}
      <span aria-hidden className={`relative h-6 w-11 shrink-0 rounded-full transition ${s[k] ? "bg-brand" : "bg-line-strong"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${s[k] ? "start-[1.375rem]" : "start-0.5"}`} />
      </span>
    </button>
  );

  return (
    <div className="space-y-3">
      <fieldset>
        <legend className="label">{A11Y_PREFS.textSize.label}</legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={A11Y_PREFS.textSize.label}>
          {A11Y_PREFS.textSize.steps.map((label, i) => (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={s.textSize === i}
              onClick={() => update({ ...s, textSize: i as 0 | 1 | 2 })}
              className={`min-h-12 rounded-xl border px-2 transition ${
                s.textSize === i ? "border-brand bg-brand-tint font-semibold" : "border-line bg-surface hover:border-line-strong"
              }`}
              style={{ fontSize: `${1 + i * 0.15}rem` }}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-2 sm:grid-cols-3">
        {toggle("contrast")}
        {toggle("links")}
        {toggle("motion")}
      </div>
      <button type="button" onClick={() => update(A11Y_DEFAULT)} className="btn-ghost btn-sm">
        איפוס להגדרות ברירת המחדל
      </button>
      <p className="text-xs text-muted">ההגדרות נשמרות בדפדפן הזה בלבד וחלות על כל דפי האתר.</p>
    </div>
  );
}
