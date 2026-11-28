import { LoginForm } from "@/components/AuthForms";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="mb-1 font-display text-3xl font-bold">התחברות</h1>
      <p className="mb-5 text-sm text-muted">כדי להזמין ולעקוב אחר ההזמנות שלכם</p>
      <LoginForm next={next && next.startsWith("/") ? next : "/"} />
    </>
  );
}
