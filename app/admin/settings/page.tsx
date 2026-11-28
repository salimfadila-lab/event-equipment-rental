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
        </AdminForm>
      </section>
    </div>
  );
}
