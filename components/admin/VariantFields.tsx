import type { Variant } from "@/lib/types";

export function VariantFields({ productId, variant }: { productId: string; variant?: Variant }) {
  return (
    <>
      <input type="hidden" name="product_id" value={productId} />
      {variant && <input type="hidden" name="id" value={variant.id} />}
      <label className="w-28">
        <span className="label">צבע</span>
        <input name="color" defaultValue={variant?.color ?? ""} className="field" />
      </label>
      <label className="w-32">
        <span className="label">סוג / גודל</span>
        <input name="size_or_type" defaultValue={variant?.size_or_type ?? ""} className="field" />
      </label>
      <label className="w-28">
        <span className="label">מחיר מיוחד ₪</span>
        <input name="daily_price" type="number" step="0.01" min="0" defaultValue={variant?.daily_price ?? ""} className="field" placeholder="כמו המוצר" />
      </label>
      <label className="w-24">
        <span className="label">מלאי כולל</span>
        <input name="total_stock" type="number" min="0" step="1" required defaultValue={variant?.total_stock ?? 0} className="field" />
      </label>
      <label className="w-16">
        <span className="label">סדר</span>
        <input name="sort" type="number" defaultValue={variant?.sort ?? 0} className="field" />
      </label>
      <label className="w-44">
        <span className="label">תמונה</span>
        <input name="image" type="file" accept="image/*" className="field text-xs" />
      </label>
      <label className="flex items-center gap-1.5 pb-3 text-sm">
        <input type="checkbox" name="is_active" defaultChecked={variant?.is_active ?? true} className="h-4 w-4" />
        פעיל
      </label>
    </>
  );
}
