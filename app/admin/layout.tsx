import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { SparkIcon } from "@/components/icons";
import { getSessionProfile } from "@/lib/supabase/server";
import { isDemo } from "@/lib/catalog";
import { EmptyState } from "@/components/ui";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (isDemo()) {
    return (
      <main className="p-6">
        <EmptyState title="ממשק הניהול עוד לא פעיל" text="ממשק הניהול יפעל לאחר חיבור מסד הנתונים והגדרת משתמש מנהל (ראו README)." action={<Link href="/" className="btn-brand">לאתר</Link>} />
      </main>
    );
  }
  const { profile } = await getSessionProfile();
  if (profile?.role !== "admin") redirect("/login?next=/admin");

  return (
    <div className="min-h-dvh lg:flex">
      <aside className="bg-dark p-3 text-white lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:shrink-0 lg:p-4">
        <Link href="/admin" className="mb-3 hidden items-center gap-2 px-2 lg:flex">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand">
            <SparkIcon />
          </span>
          <span>
            <span className="block text-xs text-brand-soft">ממשק ניהול</span>
            <span className="block font-bold">השכרת ציוד</span>
          </span>
        </Link>
        <AdminNav />
        <Link href="/" className="mt-4 hidden px-3 text-xs text-white/60 hover:text-white lg:block">
          → לאתר הלקוחות
        </Link>
      </aside>
      <div className="min-w-0 flex-1 p-4 lg:p-8">{children}</div>
    </div>
  );
}
