// Preview catalog used ONLY when Supabase is not configured, so the UI can be reviewed
// before the database exists. Mirrors supabase/seed.sql. Never used in production.
import type { Category, Product, Variant } from "@/lib/types";

let n = 0;
const id = () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;

const cat = (slug: string, name: string, sort: number): Category => ({ id: id(), slug, name, image_url: null, sort, is_active: true });

export const demoCategories: Category[] = [
  cat("chairs", "כיסאות", 1),
  cat("tables", "שולחנות", 2),
  cat("grass", "דשא", 3),
  cat("tablecloths", "מפות", 4),
  cat("chair-covers", "כיסויי כיסאות", 5),
  cat("arches", "קשתות מעבר", 6),
];

type DemoProduct = Product & { variants: Variant[] };
const products: DemoProduct[] = [];

function product(slug: string, name: string, description: string, price: number, unit: string, sort: number, variants: Partial<Variant>[], attributes: Record<string, string> = {}) {
  const c = demoCategories.find((x) => x.slug === slug)!;
  const pid = id();
  products.push({
    id: pid,
    category_id: c.id,
    name,
    description,
    image_url: null,
    base_daily_price: price,
    unit_label: unit,
    attributes,
    sort,
    is_active: true,
    variants: variants.map((v, i) => ({
      id: id(),
      product_id: pid,
      color: v.color ?? null,
      size_or_type: v.size_or_type ?? null,
      image_url: null,
      daily_price: null,
      total_stock: v.total_stock ?? 0,
      sort: i,
      is_active: true,
    })),
  });
}

const colors5 = ["אפור", "לבן", "שחור", "זהב", "כחול כהה"];
["א׳", "ב׳", "ג׳"].forEach((t, i) =>
  product("chairs", `כיסא דגם ${t}`, "כיסא אירועים מעוצב, נוח ויציב, מתאים לחתונות ולאירועי ערב.", 5, "כיסא", i, ["שחור", "לבן", "זהב"].map((color) => ({ color, total_stock: 300 }))),
);
["א׳", "ב׳", "ג׳"].forEach((t, i) =>
  product("tables", `שולחן דגם ${t}`, "שולחן אירועים יציב עם משטח חלק, זמין בשני גדלים.", 20, "שולחן", i, ["גדול", "קטן"].map((size_or_type) => ({ size_or_type, total_stock: 40 }))),
);
product("grass", "דשא סינטטי", "דשא סינטטי איכותי המושכר לפי גלילים בגודל קבוע.", 10, "גליל", 0, [
  { size_or_type: 'עובי 5 ס"מ', total_stock: 30 },
  { size_or_type: 'עובי 10 ס"מ', total_stock: 8 },
], { roll_size: "יעודכן על ידי העסק" });
product("tablecloths", "מפה לשולחן", "מפת בד אלגנטית, מגוהצת ומוכנה לאירוע.", 15, "מפה", 0, colors5.map((color) => ({ color, total_stock: 100 })));
product("chair-covers", "כיסוי כיסא", "כיסוי בד מתוח לכיסא, מעניק מראה אחיד ויוקרתי.", 3, "כיסוי", 0, colors5.map((color) => ({ color, total_stock: 300 })));
["א׳", "ב׳", "ג׳", "ד׳"].forEach((t, i) =>
  product("arches", `קשת דגם ${t}`, "קשת מעבר דקורטיבית לטקס או לכניסה לאירוע.", 150, "קשת", i, [{ total_stock: 3 }]),
);

export const demoProducts = products;

export function demoAllVariants() {
  return products.flatMap((p) => p.variants.map((v) => ({ v, p })));
}

/** Deterministic fake bookings so the availability badges show some variety. */
export function demoAvailable(variantId: string): number {
  const found = demoAllVariants().find((x) => x.v.id === variantId);
  if (!found) return 0;
  const last = Number(variantId.slice(-2));
  const used = Math.round(found.v.total_stock * ((last * 37) % 100) / 160);
  return Math.max(0, found.v.total_stock - used);
}
