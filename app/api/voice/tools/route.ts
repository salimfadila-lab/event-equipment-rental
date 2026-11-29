import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { readCart, writeCart } from "@/lib/cart";
import { availabilityFor, cartSummary, catalogSummary, checkDates } from "@/lib/voice/catalog-tools";

/**
 * Executes the voice agent's tool calls on the server, against the same catalog,
 * availability and cart logic the website uses. The browser agent only forwards calls here.
 */

const ISO = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD");
const UUID = z.string().regex(/^[0-9a-f-]{36}$/i);

const schemas = {
  get_catalog: z.object({}),
  check_availability: z.object({ variant_ids: z.array(UUID).min(1).max(30), start: ISO, end: ISO }),
  set_rental_dates: z.object({ start: ISO, end: ISO }),
  add_to_cart: z.object({ variant_id: UUID, qty: z.number().int().min(1).max(5000) }),
  remove_from_cart: z.object({ variant_id: UUID }),
  get_cart: z.object({}),
};

type ToolName = keyof typeof schemas;

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const body = (await req.json().catch(() => null)) as { name?: string; args?: unknown } | null;
  const name = body?.name as ToolName | undefined;
  if (!name || !(name in schemas)) return NextResponse.json({ error: "unknown_tool" }, { status: 400 });

  const parsed = schemas[name].safeParse(body?.args ?? {});
  if (!parsed.success) return NextResponse.json({ error: "invalid_args", details: parsed.error.issues.map((i) => i.message) }, { status: 400 });
  const args = parsed.data as Record<string, unknown>;

  switch (name) {
    case "get_catalog":
      return NextResponse.json(await catalogSummary());

    case "check_availability":
      return NextResponse.json(await availabilityFor(args.variant_ids as string[], args.start as string, args.end as string));

    case "set_rental_dates": {
      const d = checkDates(args.start as string, args.end as string);
      if (!d.ok) return NextResponse.json(d);
      const cart = await readCart();
      await writeCart({ ...cart, start: d.start, end: d.end });
      revalidatePath("/", "layout");
      return NextResponse.json({ ...d, cart: await cartSummary({ ...cart, start: d.start, end: d.end }) });
    }

    case "add_to_cart": {
      const cart = await readCart();
      const id = args.variant_id as string;
      const qty = args.qty as number;
      const { items } = await catalogSummary();
      if (!items.some((i) => i.variant_id === id)) return NextResponse.json({ ok: false, error: "המוצר לא נמצא בקטלוג" });
      const next = { ...cart, items: [...cart.items.filter((i) => i.variantId !== id), { variantId: id, qty }] };
      const summary = await cartSummary(next);
      const line = summary.lines.find((l) => l.variant_id === id);
      if (line && line.available !== null && !line.enough_stock) {
        return NextResponse.json({ ok: false, error: `זמינים רק ${line.available} בתאריכים שנבחרו`, available: line.available });
      }
      await writeCart(next);
      revalidatePath("/", "layout");
      return NextResponse.json({ ok: true, cart: summary });
    }

    case "remove_from_cart": {
      const cart = await readCart();
      const next = { ...cart, items: cart.items.filter((i) => i.variantId !== args.variant_id) };
      await writeCart(next);
      revalidatePath("/", "layout");
      return NextResponse.json({ ok: true, cart: await cartSummary(next) });
    }

    case "get_cart":
      return NextResponse.json(await cartSummary(await readCart()));
  }
}
