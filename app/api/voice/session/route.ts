import { NextResponse, type NextRequest } from "next/server";

/**
 * Creates a short-lived Realtime client secret for the browser.
 * The real OPENAI_API_KEY never leaves the server.
 * Docs: POST https://api.openai.com/v1/realtime/client_secrets → { value }
 */

const REALTIME_MODEL = "gpt-realtime-2.1";
const VOICE = "marin";

// naive per-IP limit so the endpoint can't be used to mint unlimited sessions
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 10;

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

export async function POST(req: NextRequest) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "not_configured", message: "העוזר הקולי עוד לא הוגדר (חסר OPENAI_API_KEY)." }, { status: 503 });
  }

  // same-origin only
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "rate_limited", message: "יותר מדי שיחות בזמן קצר. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }

  const res = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      session: {
        type: "realtime",
        model: REALTIME_MODEL,
        audio: { output: { voice: VOICE } },
      },
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("realtime client_secrets failed", res.status, detail.slice(0, 500));
    return NextResponse.json({ error: "upstream", message: "לא ניתן להתחיל שיחה כרגע." }, { status: 502 });
  }

  const data = (await res.json()) as { value?: string; expires_at?: number };
  if (!data.value) return NextResponse.json({ error: "upstream", message: "לא ניתן להתחיל שיחה כרגע." }, { status: 502 });

  return NextResponse.json(
    { value: data.value, expires_at: data.expires_at, model: REALTIME_MODEL },
    { headers: { "Cache-Control": "no-store" } },
  );
}
