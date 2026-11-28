import { RegisterForm } from "@/components/AuthForms";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="mb-1 font-display text-3xl font-bold">הרשמה</h1>
      <p className="mb-5 text-sm text-muted">חשבון אישי נדרש לביצוע הזמנה</p>
      <RegisterForm next={next && next.startsWith("/") ? next : "/"} />
    </>
  );
}
