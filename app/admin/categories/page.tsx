import { saveCategory } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin/Forms";
import { ProductImage } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";

function Fields({ c }: { c?: Category }) {
  return (
    <>
      {c && <input type="hidden" name="id" value={c.id} />}
      <label className="w-40">
        <span className="label">שם</span>
        <input name="name" required defaultValue={c?.name} className="field" />
      </label>
      <label className="w-36">
        <span className="label">מזהה (באנגלית)</span>
        <input name="slug" required defaultValue={c?.slug} dir="ltr" className="field" />
      </label>
      <label className="w-20">
        <span className="label">סדר</span>
        <input name="sort" type="number" defaultValue={c?.sort ?? 0} className="field" />
      </label>
      <label className="w-48">
        <span className="label">תמונה</span>
        <input name="image" type="file" accept="image/*" className="field text-xs" />
      </label>
      <label className="flex items-center gap-1.5 pb-3 text-sm">
        <input type="checkbox" name="is_active" defaultChecked={c?.is_active ?? true} className="h-4 w-4" />
        מוצגת
      </label>
    </>
  );
}

export default async function AdminCategoriesPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("*").order("sort");
  const categories = (data ?? []) as Category[];

  return (
    <div className="max-w-5xl space-y-6">
      <h1 className="font-display text-3xl font-bold">קטגוריות</h1>
      <ul className="space-y-3">
        {categories.map((c) => (
          <li key={c.id} className="card flex items-start gap-3 p-3">
            <ProductImage src={c.image_url} alt={c.name} className="h-16 w-16 shrink-0 rounded-md" />
            <AdminForm action={saveCategory} inline>
              <Fields c={c} />
            </AdminForm>
          </li>
        ))}
      </ul>
      <section className="card p-4">
        <h2 className="mb-3 font-display text-lg font-bold">קטגוריה חדשה</h2>
        <AdminForm action={saveCategory} inline submitLabel="הוספה">
          <Fields />
        </AdminForm>
      </section>
    </div>
  );
}
