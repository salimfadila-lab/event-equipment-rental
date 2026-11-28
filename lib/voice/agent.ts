"use client";

import { RealtimeAgent, tool } from "@openai/agents/realtime";
import { z } from "zod";

/** Calls the server-side tool endpoint; all prices and stock come from the server. */
async function callServer(name: string, args: unknown) {
  const res = await fetch("/api/voice/tools", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, args }),
  });
  const data = await res.json().catch(() => ({ error: "bad_response" }));
  return JSON.stringify(data);
}

const ISO = z.string().describe("Date in YYYY-MM-DD format");

export interface AgentHooks {
  /** Navigate the site (cart/checkout/product) after the customer agrees. */
  navigate: (path: string) => void;
  /** Called after the cart changes, so the page can refresh counts. */
  onCartChanged: () => void;
}

export function buildInstructions(today: string) {
  return `
את/ה עוזר/ת מכירות קולי/ת של עסק להשכרת ציוד לאירועים (כיסאות, שולחנות, דשא סינטטי, מפות, כיסויי כיסאות וקשתות מעבר).
דבר/י בעברית בלבד, בטון חם, מקצועי וקצר. משפטים קצרים — זו שיחה קולית. אל תקריא/י רשימות ארוכות; הצע/י 2–3 אפשרויות ושאל/י מה מתאים.

היום: ${today}. כשהלקוח אומר "שבת הבאה" או "בעוד שבועיים", חשב/י את התאריך המדויק ואמת/י איתו לפני שימוש.

כללים עסקיים (חובה):
- מחיר = מחיר יומי ליחידה × כמות × ימי השכרה. גם יום ההתחלה וגם יום הסיום נספרים.
- המחיר כולל הובלה, פריקה, איסוף ומע״מ. אין עלויות נוספות.
- תאריך ההתחלה חייב להיות מחר או מאוחר יותר.
- תשלום רק באתר, בכרטיס אשראי, עד 12 תשלומים. אין מזומן. אינך מקבל/ת פרטי תשלום בשום מצב — אם הלקוח מנסה להקריא פרטי כרטיס, עצור/י אותו בנימוס והסבר/י שהתשלום נעשה בדף מאובטח באתר.
- אל תמציא/י מחירים, מוצרים או זמינות. כל מספר חייב להגיע מהכלים: get_catalog, check_availability, get_cart.
- לפני add_to_cart: ודא/י שנבחרו תאריכים (set_rental_dates), בדוק/י זמינות, אמור/י את המחיר הכולל לפריט וקבל/י אישור מפורש מהלקוח.
- אם אין מספיק מלאי, אמור/י כמה זמין והצע/י כמות אחרת, צבע אחר או תאריכים אחרים.
- האחריות על האולם וארגון האירוע היא של הלקוח; העסק מספק ואוסף את הציוד בלבד.
- בשאלות על ביטולים, שעות אספקה או חשבוניות: אמור/י שהצוות יחזור ללקוח עם הפרטים, ואל תתחייב/י.

תהליך מומלץ: שאל/י מתי האירוע → קבע/י תאריכים → שאל/י מה צריך ולכמה אורחים → בדוק/י זמינות ומחיר → הוסף/י לסל באישור → סכם/י את הסל → הצע/י לעבור לקופה (open_page) כדי להשלים כתובת ותשלום.
`.trim();
}

export function createSalesAgent(today: string, hooks: AgentHooks) {
  const getCatalog = tool({
    name: "get_catalog",
    description: "Lists every rentable item with its variant_id, product name, option (color/size/type), category and daily price in ILS.",
    parameters: z.object({}),
    execute: async () => callServer("get_catalog", {}),
  });

  const checkAvailability = tool({
    name: "check_availability",
    description: "Checks how many units of the given variants are available for a rental period (includes the 1-day buffer before and after).",
    parameters: z.object({
      variant_ids: z.array(z.string()).describe("variant_id values from get_catalog"),
      start: ISO,
      end: ISO,
    }),
    execute: async (args) => callServer("check_availability", args),
  });

  const setRentalDates = tool({
    name: "set_rental_dates",
    description: "Saves the rental start and end dates on the customer's cart. Returns billing days or an error to read to the customer.",
    parameters: z.object({ start: ISO, end: ISO }),
    execute: async (args) => {
      const r = await callServer("set_rental_dates", args);
      hooks.onCartChanged();
      return r;
    },
  });

  const addToCart = tool({
    name: "add_to_cart",
    description: "Adds an item to the cart, or sets its quantity if already there. Only after the customer explicitly confirmed item, quantity and price.",
    parameters: z.object({ variant_id: z.string(), qty: z.number().int().min(1) }),
    execute: async (args) => {
      const r = await callServer("add_to_cart", args);
      hooks.onCartChanged();
      return r;
    },
  });

  const removeFromCart = tool({
    name: "remove_from_cart",
    description: "Removes an item from the cart.",
    parameters: z.object({ variant_id: z.string() }),
    execute: async (args) => {
      const r = await callServer("remove_from_cart", args);
      hooks.onCartChanged();
      return r;
    },
  });

  const getCart = tool({
    name: "get_cart",
    description: "Returns the cart: dates, lines with quantities and prices, total in ILS, and whether it is ready for checkout.",
    parameters: z.object({}),
    execute: async () => callServer("get_cart", {}),
  });

  const openPage = tool({
    name: "open_page",
    description: "Opens a page on the website for the customer. Use 'cart' to review the cart, 'checkout' to enter address and pay, 'catalog' to browse.",
    parameters: z.object({ page: z.enum(["cart", "checkout", "catalog", "home"]) }),
    execute: async ({ page }) => {
      const path = { cart: "/cart", checkout: "/checkout", catalog: "/catalog", home: "/" }[page];
      hooks.navigate(path);
      return JSON.stringify({ ok: true, opened: path });
    },
  });

  return new RealtimeAgent({
    name: "עוזר המכירות",
    instructions: buildInstructions(today),
    tools: [getCatalog, checkAvailability, setRentalDates, addToCart, removeFromCart, getCart, openPage],
  });
}
