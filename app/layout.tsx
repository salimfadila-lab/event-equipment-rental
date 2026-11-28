import type { Metadata, Viewport } from "next";
import { Rubik } from "next/font/google";
import "./globals.css";

const rubik = Rubik({ subsets: ["hebrew", "latin"], variable: "--font-rubik", display: "swap" });

export const metadata: Metadata = {
  title: "השכרת ציוד לאירועים",
  description: "כיסאות, שולחנות, דשא, מפות, כיסויים וקשתות — עם הובלה ואיסוף עד מקום האירוע",
};

export const viewport: Viewport = {
  themeColor: "#fff8f3",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl" className={rubik.variable}>
      <body className="min-h-dvh bg-bg antialiased">{children}</body>
    </html>
  );
}
