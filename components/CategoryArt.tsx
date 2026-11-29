// Line-art illustrations per category, used until the owner uploads real photos.
type Kind = "chairs" | "tables" | "grass" | "tablecloths" | "chair-covers" | "arches" | "default";

const art: Record<Kind, React.ReactNode> = {
  chairs: (
    <>
      <path d="M38 20c0-6 6-10 12-10s12 4 12 10v32H38z" />
      <path d="M38 34h24M38 44h24" opacity=".5" />
      <path d="M33 52h34l-2 8H35z" />
      <path d="M37 60l-3 26M63 60l3 26M45 60l-1 22M55 60l1 22" />
    </>
  ),
  tables: (
    <>
      <ellipse cx="50" cy="40" rx="34" ry="9" />
      <path d="M16 40v6c0 5 15 9 34 9s34-4 34-9v-6" />
      <path d="M50 55v26M38 86h24M50 81v5" />
      <path d="M44 31c2-6 10-6 12 0M50 25v6" opacity=".6" />
    </>
  ),
  grass: (
    <>
      <path d="M12 74h76v10H12z" />
      <path d="M16 74c2-12 4-16 6-20M24 74c0-10 2-18 6-24M32 74c1-9 0-15-3-21M40 74c1-12 4-20 8-26M50 74c0-8-2-14-5-20M58 74c1-10 4-17 8-22M66 74c-1-9-3-14-6-19M74 74c1-11 3-17 7-22M82 74c0-7-2-12-5-16" />
      <circle cx="74" cy="26" r="7" opacity=".5" />
    </>
  ),
  tablecloths: (
    <>
      <path d="M14 34h72l-6 44H20z" />
      <path d="M20 78c4-4 8 4 12 0s8 4 12 0 8 4 12 0 8 4 12 0 8 4 12 0" />
      <path d="M30 34l-4 40M50 34v42M70 34l4 40" opacity=".45" />
      <ellipse cx="50" cy="34" rx="36" ry="6" />
    </>
  ),
  "chair-covers": (
    <>
      <path d="M36 16c0-4 6-6 14-6s14 2 14 6v38H36z" />
      <path d="M32 54h36l4 30H28z" />
      <path d="M40 54c4 8 16 8 20 0" />
      <path d="M46 62c-4 6-8 8-12 8M54 62c4 6 8 8 12 8" opacity=".6" />
    </>
  ),
  arches: (
    <>
      <path d="M22 88V44a28 28 0 0 1 56 0v44" />
      <path d="M30 88V46a20 20 0 0 1 40 0v42" opacity=".5" />
      <circle cx="26" cy="34" r="5" />
      <circle cx="36" cy="22" r="4" />
      <circle cx="50" cy="17" r="5" />
      <circle cx="64" cy="22" r="4" />
      <circle cx="74" cy="34" r="5" />
      <path d="M16 88h68" />
    </>
  ),
  default: (
    <>
      <path d="M20 40l30-16 30 16-30 16z" />
      <path d="M20 40v28l30 16 30-16V40M50 56v28" />
    </>
  ),
};

export function CategoryArt({ kind, className, label }: { kind?: string | null; className?: string; label: string }) {
  const k = (kind && kind in art ? kind : "default") as Kind;
  return (
    <div
      role="img"
      aria-label={label}
      className={`relative flex items-center justify-center overflow-hidden bg-[radial-gradient(120%_90%_at_70%_10%,var(--color-brand-tint),var(--color-surface-mid)_55%,var(--color-surface-high))] text-brand-deep ${className ?? ""}`}
    >
      <svg viewBox="0 0 100 100" className="h-3/5 max-h-40 w-auto drop-shadow-sm" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {art[k]}
      </svg>
      <span className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_14px,rgba(140, 42, 65,0.05)_14px_15px)]" />
    </div>
  );
}
