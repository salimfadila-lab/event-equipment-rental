import Link from "next/link";
import { CategoryArt } from "@/components/CategoryArt";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[80dvh] max-w-md flex-col items-center justify-center p-6 text-center">
      <CategoryArt kind="arches" label="" className="h-40 w-40 rounded-full" />
      <h1 className="mt-6 font-display text-3xl font-bold">העמוד לא נמצא</h1>
      <p className="mt-2 text-ink-soft">ייתכן שהקישור שגוי או שהמוצר כבר לא זמין.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/catalog" className="btn-brand">
          לקטלוג
        </Link>
        <Link href="/" className="btn-ghost">
          לדף הבית
        </Link>
      </div>
    </main>
  );
}
