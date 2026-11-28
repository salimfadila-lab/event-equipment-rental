import type { Category, Product } from "@/lib/types";

export function ProductFields({ categories, product }: { categories: Category[]; product?: Product }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {product && <input type="hidden" name="id" value={product.id} />}
      <label>
        <span className="label">שם המוצר *</span>
        <input name="name" required defaultValue={product?.name} className="field" />
      </label>
      <label>
        <span className="label">קטגוריה *</span>
        <select name="category_id" required defaultValue={product?.category_id} className="field">
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="sm:col-span-2">
        <span className="label">תיאור</span>
        <textarea name="description" rows={2} defaultValue={product?.description} className="field" />
      </label>
      <label>
        <span className="label">מחיר יומי ליחידה (₪, כולל מע״מ) *</span>
        <input name="base_daily_price" type="number" step="0.01" min="0" required defaultValue={product?.base_daily_price} className="field" />
      </label>
      <label>
        <span className="label">יחידת השכרה</span>
        <input name="unit_label" defaultValue={product?.unit_label ?? "יחידה"} className="field" placeholder="כיסא / גליל / מפה" />
      </label>
      <label>
        <span className="label">גודל גליל (לדשא בלבד)</span>
        <input name="roll_size" defaultValue={product?.attributes?.roll_size} className="field" placeholder='לדוגמה: 2×5 מ׳' />
      </label>
      <label>
        <span className="label">סדר הצגה</span>
        <input name="sort" type="number" defaultValue={product?.sort ?? 0} className="field" />
      </label>
      <label>
        <span className="label">תמונה</span>
        <input name="image" type="file" accept="image/*" className="field" />
      </label>
      <label className="flex items-center gap-2 self-end pb-2">
        <input type="checkbox" name="is_active" defaultChecked={product?.is_active ?? true} className="h-5 w-5" />
        מוצג בקטלוג
      </label>
    </div>
  );
}
