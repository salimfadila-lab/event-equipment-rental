"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/catalog";

const DEMO_MSG = "מצב תצוגה מקדימה: התחברות והרשמה יפעלו לאחר חיבור מסד הנתונים.";

export interface AuthState {
  error?: string;
  message?: string;
}

function safeNext(v: FormDataEntryValue | null) {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

export async function login(_prev: AuthState | undefined, form: FormData): Promise<AuthState> {
  if (isDemo()) return { error: DEMO_MSG };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  });
  if (error) {
    return {
      error: error.message.includes("Email not confirmed") ? "יש לאשר את כתובת הדוא״ל מהמייל שנשלח אליכם" : "דוא״ל או סיסמה שגויים",
    };
  }
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next")));
}

export async function register(_prev: AuthState | undefined, form: FormData): Promise<AuthState> {
  const full_name = String(form.get("full_name") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");

  if (!full_name || !phone || !email) return { error: "יש למלא את כל השדות" };
  if (!/^0\d{1,2}-?\d{7}$/.test(phone.replace(/\s/g, ""))) return { error: "מספר טלפון לא תקין" };
  if (password.length < 8) return { error: "הסיסמה חייבת להכיל לפחות 8 תווים" };
  if (isDemo()) return { error: DEMO_MSG };

  const supabase = await createClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name, phone }, emailRedirectTo: `${site}/auth/callback?next=${encodeURIComponent(safeNext(form.get("next")))}` },
  });
  if (error) return { error: error.message.includes("registered") ? "כתובת הדוא״ל כבר רשומה" : "ההרשמה נכשלה, נסו שוב" };

  if (!data.session) {
    return { message: "נשלח אליכם מייל לאימות הכתובת. לאחר האימות אפשר להתחבר." };
  }
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function updateProfile(_prev: AuthState | undefined, form: FormData): Promise<AuthState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "יש להתחבר" };
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: String(form.get("full_name") ?? "").trim(), phone: String(form.get("phone") ?? "").trim() })
    .eq("id", user.id);
  if (error) return { error: "השמירה נכשלה" };
  revalidatePath("/account");
  return { message: "הפרטים נשמרו" };
}
