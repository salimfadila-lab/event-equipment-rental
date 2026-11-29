"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeItem, RealtimeSession } from "@openai/agents/realtime";

type Status = "idle" | "connecting" | "live" | "error";
interface Line {
  id: string;
  role: "user" | "assistant";
  text: string;
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className ?? "h-6 w-6"} aria-hidden>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

function toLines(history: RealtimeItem[]): Line[] {
  const out: Line[] = [];
  for (const item of history) {
    if (item.type !== "message" || (item.role !== "user" && item.role !== "assistant")) continue;
    const text = item.content
      .map((c) => ("transcript" in c && c.transcript) || ("text" in c && c.text) || "")
      .join(" ")
      .trim();
    if (text) out.push({ id: item.itemId, role: item.role, text });
  }
  return out.slice(-8);
}

/** Pages with their own fixed bottom action bar: lift the button above it. */
const RAISED_ON = ["/product/", "/checkout", "/dates"];

export function VoiceAssistant() {
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const session = useRef<RealtimeSession | null>(null);
  const listEnd = useRef<HTMLDivElement>(null);

  useEffect(() => listEnd.current?.scrollIntoView({ block: "end" }), [lines]);
  useEffect(() => () => session.current?.close(), []);

  const stop = useCallback(() => {
    session.current?.close();
    session.current = null;
    setStatus("idle");
    setSpeaking(false);
    setMuted(false);
  }, []);

  const start = useCallback(async () => {
    setError(null);
    setStatus("connecting");
    try {
      const tokenRes = await fetch("/api/voice/session", { method: "POST" });
      const token = (await tokenRes.json()) as { value?: string; model?: string; message?: string };
      if (!tokenRes.ok || !token.value) throw new Error(token.message ?? "לא ניתן להתחיל שיחה כרגע.");

      // load the SDK only when the customer starts a conversation
      const [{ RealtimeSession }, { createSalesAgent }] = await Promise.all([import("@openai/agents/realtime"), import("@/lib/voice/agent")]);
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
      const agent = createSalesAgent(today, {
        navigate: (p) => router.push(p),
        onCartChanged: () => router.refresh(),
      });

      const s = new RealtimeSession(agent, {
        model: token.model ?? "gpt-realtime-2.1",
        config: {
          audio: {
            input: { transcription: { model: "gpt-4o-mini-transcribe", language: "he" } },
            output: { voice: "marin" },
          },
        },
      });
      s.on("history_updated", (h) => setLines(toLines(h)));
      s.on("audio_start", () => setSpeaking(true));
      s.on("audio_stopped", () => setSpeaking(false));
      s.on("audio_interrupted", () => setSpeaking(false));
      s.on("error", (e) => {
        console.error("voice session error", e);
      });

      await s.connect({ apiKey: token.value });
      session.current = s;
      setStatus("live");
      // greet first so the customer knows it's listening
      s.sendMessage("שלום! (הלקוח פתח את העוזר הקולי — ברך/י אותו בקצרה ושאל/י מתי האירוע)");
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const micDenied = /permission|notallowed|denied/i.test(msg);
      setError(micDenied ? "צריך לאשר גישה למיקרופון כדי לדבר עם העוזר." : msg);
      setStatus("error");
      session.current?.close();
      session.current = null;
    }
  }, [router]);

  const toggleMute = () => {
    if (!session.current) return;
    session.current.mute(!muted);
    setMuted(!muted);
  };

  const raised = RAISED_ON.some((p) => path.startsWith(p));
  const live = status === "live";

  return (
    <>
      {/* floating launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`fixed end-4 z-40 flex h-14 items-center gap-2 rounded-full bg-dark ps-4 pe-5 text-white shadow-[var(--shadow-lift)] transition hover:bg-ink md:bottom-6 ${raised ? "bottom-28" : "bottom-20"}`}
          aria-label="פתיחת העוזר הקולי"
        >
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-bright to-brand-deep">
            <MicIcon className="h-5 w-5" />
            {live && <span className="absolute inset-0 animate-ping rounded-full bg-brand/60" />}
          </span>
          <span className="text-sm font-semibold">{live ? "בשיחה" : "דברו איתנו"}</span>
        </button>
      )}

      {/* panel */}
      {open && (
        <section
          role="dialog"
          aria-label="עוזר קולי"
          className={`fixed inset-x-3 z-50 flex max-h-[70dvh] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-lift)] md:inset-x-auto md:end-6 md:bottom-6 md:w-96 ${raised ? "bottom-28" : "bottom-20"}`}
        >
          <header className="flex items-center gap-3 bg-dark px-4 py-3 text-white">
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-bright to-brand-deep">
              <MicIcon className="h-5 w-5" />
              {live && speaking && <span className="absolute inset-0 animate-ping rounded-full bg-brand/50" />}
            </span>
            <div className="flex-1">
              <p className="font-semibold">עוזר המכירות הקולי</p>
              <p className="text-xs text-white/60" aria-live="polite">
                {status === "idle" && "זמינות, מחירים והזמנה — בקול"}
                {status === "connecting" && "מתחבר…"}
                {live && (muted ? "המיקרופון מושתק" : speaking ? "מדבר…" : "מקשיב…")}
                {status === "error" && "השיחה לא התחילה"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                stop();
                setOpen(false);
              }}
              className="rounded-full p-2 text-white/70 hover:bg-white/10 hover:text-white"
              aria-label="סגירה"
            >
              ✕
            </button>
          </header>

          <div className="flex-1 space-y-2 overflow-y-auto bg-surface-low p-4 text-sm">
            {lines.length === 0 && status !== "error" && (
              <div className="space-y-2 text-ink-soft">
                <p>אפשר לשאול למשל:</p>
                <ul className="space-y-1 text-muted">
                  <li>• &quot;כמה עולים 100 כיסאות לבנים לשלושה ימים?&quot;</li>
                  <li>• &quot;יש לכם קשת לחתונה ב-15 בדצמבר?&quot;</li>
                  <li>• &quot;תוסיף לי 10 שולחנות גדולים לסל&quot;</li>
                </ul>
                <p className="pt-1 text-xs text-muted">התשלום נעשה רק בדף התשלום המאובטח באתר. השיחה מתומללת לצורך הצגה בלבד.</p>
              </div>
            )}
            {lines.map((l) => (
              <p
                key={l.id}
                className={`max-w-[85%] rounded-2xl px-3 py-2 ${l.role === "user" ? "ms-auto bg-brand-tint text-ink" : "me-auto border border-line bg-surface"}`}
              >
                {l.text}
              </p>
            ))}
            {error && (
              <p role="alert" className="rounded-xl bg-err-soft px-3 py-2 text-err">
                {error}
              </p>
            )}
            <div ref={listEnd} />
          </div>

          <footer className="flex items-center gap-2 border-t border-line/60 p-3">
            {live ? (
              <>
                <button type="button" onClick={toggleMute} className="btn-ghost btn-sm flex-1">
                  {muted ? "ביטול השתקה" : "השתקה"}
                </button>
                <button type="button" onClick={stop} className="btn-sm btn flex-1 bg-err text-white hover:opacity-90">
                  סיום שיחה
                </button>
              </>
            ) : (
              <button type="button" onClick={start} disabled={status === "connecting"} className="btn-brand w-full">
                <MicIcon className="h-5 w-5" />
                {status === "connecting" ? "מתחבר…" : status === "error" ? "ניסיון נוסף" : "התחלת שיחה"}
              </button>
            )}
          </footer>
        </section>
      )}
    </>
  );
}
