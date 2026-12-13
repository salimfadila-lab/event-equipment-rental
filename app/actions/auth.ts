"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth, getUser } from "@/lib/auth/server";
import { createClient, ensureProfile } from "@/lib/supabase/server";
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
  const { error } = await auth().signIn.email({
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  });
  if (error) {
    return { error: error.code === "EMAIL_NOT_VERIFIED" ? "יש לאשר את כתובת הדוא״ל מהמייל שנשלח אליכם" : "דוא״ל או סיסמה שגויים" };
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

  const { data, error } = await auth().signUp.email({ email, password, name: full_name });
  if (error || !data?.user) {
    return { error: error?.code === "USER_ALREADY_EXISTS" || error?.code?.includes("ALREADY_EXISTS") ? "כתובת הדוא״ל כבר רשומה" : "ההרשמה נכשלה, נסו שוב" };
  }
  // Neon Auth owns the user; the app's profile row (phone, role) is created right away.
  await ensureProfile({ id: data.user.id, email: data.user.email, name: full_name }, phone);

  if (!data.token) {
    return { message: "נשלח אליכם מייל לאימות הכתובת. לאחר האימות אפשר להתחבר." };
  }
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  if (!isDemo()) await auth().signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function updateProfile(_prev: AuthState | undefined, form: FormData): Promise<AuthState> {
  const user = await getUser();
  if (!user) return { error: "יש להתחבר" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: String(form.get("full_name") ?? "").trim(), phone: String(form.get("phone") ?? "").trim() })
    .eq("id", user.id);
  if (error) return { error: "השמירה נכשלה" };
  revalidatePath("/account");
  return { message: "הפרטים נשמרו" };
}
