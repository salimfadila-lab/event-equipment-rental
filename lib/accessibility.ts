// Accessibility: display preferences (client) and statement contact details (server).

/** Display preferences a visitor can turn on; each maps to a class on <html>. */
export const A11Y_PREFS = {
  textSize: { label: "הגדלת טקסט", classes: ["", "a11y-text-lg", "a11y-text-xl"], steps: ["רגיל", "גדול", "גדול מאוד"] },
  contrast: { label: "ניגודיות גבוהה", class: "a11y-contrast" },
  links: { label: "הדגשת קישורים", class: "a11y-links" },
  motion: { label: "עצירת אנימציות", class: "a11y-no-motion" },
} as const;

export interface A11yState {
  textSize: 0 | 1 | 2;
  contrast: boolean;
  links: boolean;
  motion: boolean;
}

export const A11Y_DEFAULT: A11yState = { textSize: 0, contrast: false, links: false, motion: false };
export const A11Y_STORAGE_KEY = "a11y-prefs";

/** Classes to put on <html> for a given preference state. */
export function a11yClasses(s: A11yState): string[] {
  const out: string[] = [];
  const size = A11Y_PREFS.textSize.classes[s.textSize];
  if (size) out.push(size);
  if (s.contrast) out.push(A11Y_PREFS.contrast.class);
  if (s.links) out.push(A11Y_PREFS.links.class);
  if (s.motion) out.push(A11Y_PREFS.motion.class);
  return out;
}

export function parseA11y(raw: string | null): A11yState {
  try {
    const v = JSON.parse(raw ?? "{}") as Partial<A11yState>;
    return {
      textSize: v.textSize === 1 || v.textSize === 2 ? v.textSize : 0,
      contrast: v.contrast === true,
      links: v.links === true,
      motion: v.motion === true,
    };
  } catch {
    return A11Y_DEFAULT;
  }
}

/**
 * Inline script for <head>: applies saved preferences before first paint (no flash).
 * Kept dependency-free; mirrors a11yClasses().
 */
export const A11Y_BOOT_SCRIPT = `(function(){try{var s=JSON.parse(localStorage.getItem("${A11Y_STORAGE_KEY}")||"{}");var c=document.documentElement.classList;if(s.textSize===1)c.add("a11y-text-lg");if(s.textSize===2)c.add("a11y-text-xl");if(s.contrast)c.add("a11y-contrast");if(s.links)c.add("a11y-links");if(s.motion)c.add("a11y-no-motion");}catch(e){}})();`;

export interface AccessibilityContact {
  coordinator: string;
  phone: string;
  email: string;
  updatedAt: string;
  complete: boolean;
}

export function toContact(values: Partial<Record<"name" | "phone" | "email" | "updated", unknown>>): AccessibilityContact {
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const c = {
    coordinator: str(values.name),
    phone: str(values.phone),
    email: str(values.email),
    updatedAt: str(values.updated) || "2026-11-29",
  };
  return { ...c, complete: Boolean(c.coordinator && (c.phone || c.email)) };
}
