import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { DemoAccountNotice } from "@/components/DemoAccountNotice";
import { ArrowLeft, LogoutIcon, ReceiptIcon, SettingsIcon } from "@/components/icons";
import { ProfileForm } from "@/components/ProfileForm";
import { Container, PageHeader } from "@/components/ui";
import { isDemo } from "@/lib/catalog";
import { getSessionProfile } from "@/lib/supabase/server";

export const metadata = { title: "החשבון שלי" };

export default async function AccountPage() {
  if (isDemo()) {
    return (
      <main>
        <PageHeader title="החשבון שלי" />
        <DemoAccountNotice />
      </main>
    );
  }
  const { user, profile } = await getSessionProfile();
  if (!user || !profile) redirect("/login?next=/account");
  const initials = profile.full_name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("") || "?";

  return (
    <main>
      <PageHeader title="החשבון שלי" />
      <Container className="max-w-2xl space-y-4 py-5">
        <section className="card flex items-center gap-4 p-5">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-bright to-brand-deep font-display text-xl font-bold text-white">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="font-display text-xl font-bold">שלום, {profile.full_name.split(" ")[0] || "לקוח"}</p>
            <p className="truncate text-sm text-muted" dir="ltr">
              {profile.email || user.email}
            </p>
          </div>
        </section>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/account/orders" className="card card-hover flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand-deep">
              <ReceiptIcon />
            </span>
            <span className="flex-1 font-semibold">ההזמנות שלי</span>
            <ArrowLeft className="h-5 w-5 text-muted" />
          </Link>
          {profile.role === "admin" && (
            <Link href="/admin" className="card card-hover flex items-center gap-3 border-dark bg-dark p-4 text-white">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-brand-bright">
                <SettingsIcon />
              </span>
              <span className="flex-1 font-semibold">ממשק ניהול</span>
              <ArrowLeft className="h-5 w-5" />
            </Link>
          )}
        </div>

        <section className="card p-5">
          <h2 className="mb-4 font-display text-xl font-bold">פרטים אישיים</h2>
          <ProfileForm fullName={profile.full_name} phone={profile.phone} email={profile.email || user.email || ""} />
        </section>

        <form action={logout}>
          <button className="btn-ghost w-full text-err hover:border-err/40 hover:bg-err-soft">
            <LogoutIcon /> התנתקות
          </button>
        </form>
      </Container>
    </main>
  );
}
