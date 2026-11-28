import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { ArrowLeft, LogoutIcon, ReceiptIcon, SettingsIcon } from "@/components/icons";
import { ProfileForm } from "@/components/ProfileForm";
import { PageHeader } from "@/components/ui";
import { getSessionProfile } from "@/lib/supabase/server";

export default async function AccountPage() {
  const { user, profile } = await getSessionProfile();
  if (!user || !profile) redirect("/login?next=/account");

  return (
    <main>
      <PageHeader title="החשבון שלי" />
      <div className="space-y-4 p-4">
        <Link href="/account/orders" className="card flex items-center gap-3 p-4">
          <ReceiptIcon className="h-6 w-6 text-gold" />
          <span className="flex-1 font-semibold">ההזמנות שלי</span>
          <ArrowLeft className="h-5 w-5 text-muted" />
        </Link>
        {profile.role === "admin" && (
          <Link href="/admin" className="card flex items-center gap-3 bg-dark p-4 text-white">
            <SettingsIcon className="h-6 w-6 text-gold-soft" />
            <span className="flex-1 font-semibold">ממשק ניהול</span>
            <ArrowLeft className="h-5 w-5" />
          </Link>
        )}
        <section className="card p-4">
          <h2 className="mb-3 text-lg font-semibold">פרטים אישיים</h2>
          <ProfileForm fullName={profile.full_name} phone={profile.phone} email={profile.email || user.email || ""} />
        </section>
        <form action={logout}>
          <button className="btn-ghost w-full text-err">
            <LogoutIcon /> התנתקות
          </button>
        </form>
      </div>
    </main>
  );
}
