import { saveSettings } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin/Forms";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("*");
  const s = Object.fromEntries((data ?? []).map((r) => [r.key, r.value])) as Record<string, unknown>;

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="font-display text-3xl font-bold">הגדרות מערכת</h1>
      <section className="card p-4">
        <AdminForm action={saveSettings}>
          <div className="grid gap-3 sm:grid-cols-3">
            <label>
              <span className="label">זמן שמירת מלאי בזמן תשלום (דקות)</span>
              <input name="hold_ttl_minutes" type="number" min={5} max={120} defaultValue={Number(s.hold_ttl_minutes ?? 15)} className="field" />
            </label>
            <label>
              <span className="label">מספר תשלומים מרבי</span>
              <input name="max_installments" type="number" min={1} max={12} defaultValue={Number(s.max_installments ?? 12)} className="field" />
            </label>
            <label>
              <span className="label">סף התראת מלאי נמוך</span>
              <input name="low_stock_threshold" type="number" min={0} defaultValue={Number(s.low_stock_threshold ?? 10)} className="field" />
            </label>
          </div>
          <label className="block">
            <span className="label">מדיניות ביטולים והחזרים (מוצגת ללקוח לפני התשלום)</span>
            <textarea name="cancellation_policy" rows={6} defaultValue={String(s.cancellation_policy ?? "")} className="field" />
          </label>

          <fieldset className="space-y-3 rounded-xl border border-line p-4">
            <legend className="px-1 font-display text-lg font-bold">הצהרת נגישות</legend>
            <p className="text-sm text-muted">
              פרטים אלה מוצגים ב
              <a href="/accessibility" className="text-brand-deep underline">
                הצהרת הנגישות
              </a>{" "}
              כדי שלקוחות יוכלו לפנות בנושא נגישות (חובה לפי תקנה 35ה). יש למלא שם וטלפון או דוא״ל.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className="label">שם רכז/ת הנגישות</span>
                <input name="accessibility_coordinator_name" defaultValue={String(s.accessibility_coordinator_name ?? "")} className="field" />
              </label>
              <label>
                <span className="label">תאריך עדכון ההצהרה</span>
                <input name="accessibility_updated_at" type="date" defaultValue={String(s.accessibility_updated_at ?? "")} className="field" />
              </label>
              <label>
                <span className="label">טלפון לפניות נגישות</span>
                <input name="accessibility_phone" type="tel" dir="ltr" defaultValue={String(s.accessibility_phone ?? "")} className="field text-right" />
              </label>
              <label>
                <span className="label">דוא״ל לפניות נגישות</span>
                <input name="accessibility_email" type="email" dir="ltr" defaultValue={String(s.accessibility_email ?? "")} className="field text-right" />
              </label>
            </div>
          </fieldset>
        </AdminForm>
      </section>
    </div>
  );
}
