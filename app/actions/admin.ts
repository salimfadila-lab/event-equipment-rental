"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/types";
import { todayIso } from "@/lib/pricing";
import { hasStorage, uploadPublicImage } from "@/lib/storage";

export interface AdminState {
  error?: string;
  message?: string;
}

async function requireAdmin() {
  const { supabase, profile } = await getSessionProfile();
  if (profile?.role !== "admin") throw new Error("FORBIDDEN");
  return supabase;
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => {
  const v = str(f, k);
  return v === "" ? null : Number(v);
};

/** Uploads to Neon Object Storage (lib/storage.ts). Callers have already passed requireAdmin(). */
async function uploadImage(_supabase: Awaited<ReturnType<typeof requireAdmin>>, file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) return undefined;
  if (!file.type.startsWith("image/")) throw new Error("קובץ התמונה אינו תקין");
  if (file.size > 5 * 1024 * 1024) throw new Error("התמונה גדולה מ-5MB");
  if (!hasStorage()) throw new Error("אחסון התמונות לא מוגדר (הריצו neon deploy)");
  try {
    return await uploadPublicImage(file);
  } catch (e) {
    if ((e as Error).message === "UNSUPPORTED_IMAGE_TYPE") throw new Error("סוג התמונה לא נתמך (JPG, PNG, WebP, GIF, AVIF)");
    console.error("image upload failed", e);
    throw new Error("העלאת התמונה נכשלה");
  }
}

// ---------------- categories ----------------
export async function saveCategory(_p: AdminState | undefined, f: FormData): Promise<AdminState> {
  try {
    const supabase = await requireAdmin();
    const id = str(f, "id");
    const row: Record<string, unknown> = {
      name: str(f, "name"),
      slug: str(f, "slug").toLowerCase().replace(/[^a-z0-9-]/g, "-"),
      sort: num(f, "sort") ?? 0,
      is_active: f.get("is_active") === "on",
    };
    if (!row.name || !row.slug) return { error: "שם ומזהה (באנגלית) הם שדות חובה" };
    const image = await uploadImage(supabase, f.get("image"));
    if (image) row.image_url = image;
    const { error } = id
      ? await supabase.from("categories").update(row).eq("id", id)
      : await supabase.from("categories").insert(row);
    if (error) return { error: error.message.includes("duplicate") ? "המזהה כבר קיים" : "השמירה נכשלה" };
    revalidatePath("/", "layout");
    return { message: "נשמר" };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

// ---------------- products ----------------
export async function saveProduct(_p: AdminState | undefined, f: FormData): Promise<AdminState> {
  let newId: string | null = null;
  try {
    const supabase = await requireAdmin();
    const id = str(f, "id");
    const price = num(f, "base_daily_price");
    if (price === null || price < 0 || Number.isNaN(price)) return { error: "מחיר יומי לא תקין" };
    const attrs: Record<string, string> = {};
    const roll = str(f, "roll_size");
    if (roll) attrs.roll_size = roll;
    const row: Record<string, unknown> = {
      category_id: str(f, "category_id"),
      name: str(f, "name"),
      description: str(f, "description"),
      base_daily_price: price,
      unit_label: str(f, "unit_label") || "יחידה",
      sort: num(f, "sort") ?? 0,
      is_active: f.get("is_active") === "on",
      attributes: attrs,
    };
    if (!row.name || !row.category_id) return { error: "שם וקטגוריה הם שדות חובה" };
    const image = await uploadImage(supabase, f.get("image"));
    if (image) row.image_url = image;

    if (id) {
      const { error } = await supabase.from("products").update(row).eq("id", id);
      if (error) return { error: "השמירה נכשלה" };
    } else {
      const { data, error } = await supabase.from("products").insert(row).select("id").single();
      if (error || !data) return { error: "השמירה נכשלה" };
      // every product gets at least one orderable variant
      await supabase.from("product_variants").insert({ product_id: data.id, total_stock: 0 });
      newId = data.id;
    }
    revalidatePath("/", "layout");
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (newId) redirect(`/admin/products/${newId}`);
  return { message: "נשמר. שינוי מחיר חל על הזמנות חדשות בלבד." };
}

export async function saveVariant(_p: AdminState | undefined, f: FormData): Promise<AdminState> {
  try {
    const supabase = await requireAdmin();
    const id = str(f, "id");
    const price = num(f, "daily_price");
    const row: Record<string, unknown> = {
      product_id: str(f, "product_id"),
      color: str(f, "color") || null,
      size_or_type: str(f, "size_or_type") || null,
      daily_price: price === null || Number.isNaN(price) ? null : price,
      sort: num(f, "sort") ?? 0,
      is_active: f.get("is_active") === "on",
    };
    const image = await uploadImage(supabase, f.get("image"));
    if (image) row.image_url = image;

    const stock = num(f, "total_stock");
    if (stock === null || !Number.isInteger(stock) || stock < 0) return { error: "מלאי חייב להיות מספר שלם" };

    if (id) {
      const { error } = await supabase.from("product_variants").update(row).eq("id", id);
      if (error) return { error: "השמירה נכשלה" };
      const { error: stockErr } = await supabase.rpc("set_variant_stock", { p_variant_id: id, p_new_total: stock });
      if (stockErr) return { error: stockError(stockErr.message) };
    } else {
      const { error } = await supabase.from("product_variants").insert({ ...row, total_stock: stock });
      if (error) return { error: "השמירה נכשלה" };
    }
    revalidatePath("/", "layout");
    return { message: "נשמר" };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

function stockError(msg: string) {
  if (msg.includes("STOCK_BELOW_ALLOCATED")) {
    const peak = msg.split(":")[1];
    return `לא ניתן להקטין את המלאי מתחת ל-${peak} יחידות שכבר הוקצו להזמנות עתידיות`;
  }
  return "עדכון המלאי נכשל";
}

export async function setStock(_p: AdminState | undefined, f: FormData): Promise<AdminState> {
  try {
    const supabase = await requireAdmin();
    const stock = num(f, "total_stock");
    if (stock === null || !Number.isInteger(stock) || stock < 0) return { error: "מספר לא תקין" };
    const { error } = await supabase.rpc("set_variant_stock", { p_variant_id: str(f, "variant_id"), p_new_total: stock });
    if (error) return { error: stockError(error.message) };
    revalidatePath("/admin", "layout");
    return { message: "עודכן" };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

// ---------------- orders ----------------
export async function setOrderStatus(_p: AdminState | undefined, f: FormData): Promise<AdminState> {
  try {
    const supabase = await requireAdmin();
    const status = str(f, "status") as OrderStatus;
    if (status === "cancelled" && f.get("confirm_cancel") !== "on") {
      return { error: "יש לסמן אישור ביטול. ביטול משחרר את המלאי; החזר כספי מתבצע מול ספק הסליקה." };
    }
    const { error } = await supabase.rpc("admin_set_order_status", { p_order_id: str(f, "order_id"), p_status: status });
    if (error) return { error: error.message.includes("ORDER_NOT_PAID") ? "לא ניתן לקדם הזמנה שלא שולמה" : "העדכון נכשל" };
    revalidatePath("/admin", "layout");
    revalidatePath("/account", "layout");
    return { message: "הסטטוס עודכן" };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

// ---------------- settings ----------------
export async function saveSettings(_p: AdminState | undefined, f: FormData): Promise<AdminState> {
  try {
    const supabase = await requireAdmin();
    const ttl = num(f, "hold_ttl_minutes");
    const maxInst = num(f, "max_installments");
    const low = num(f, "low_stock_threshold");
    if (!ttl || ttl < 5 || ttl > 120) return { error: "זמן שמירת מלאי: בין 5 ל-120 דקות" };
    if (!maxInst || maxInst < 1 || maxInst > 12) return { error: "מספר תשלומים מרבי: בין 1 ל-12" };
    const a11yEmail = str(f, "accessibility_email");
    if (a11yEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a11yEmail)) return { error: "כתובת דוא״ל לפניות נגישות אינה תקינה" };
    const rows = [
      { key: "hold_ttl_minutes", value: ttl },
      { key: "max_installments", value: maxInst },
      { key: "low_stock_threshold", value: low ?? 10 },
      { key: "cancellation_policy", value: str(f, "cancellation_policy") },
      { key: "accessibility_coordinator_name", value: str(f, "accessibility_coordinator_name") },
      { key: "accessibility_phone", value: str(f, "accessibility_phone") },
      { key: "accessibility_email", value: str(f, "accessibility_email") },
      { key: "accessibility_updated_at", value: /^\d{4}-\d{2}-\d{2}$/.test(str(f, "accessibility_updated_at")) ? str(f, "accessibility_updated_at") : todayIso() },
    ];
    const { error } = await supabase.from("settings").upsert(rows);
    if (error) return { error: "השמירה נכשלה" };
    revalidatePath("/", "layout");
    return { message: "ההגדרות נשמרו" };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
