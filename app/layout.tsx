import type { Metadata, Viewport } from "next";
import { Frank_Ruhl_Libre, Rubik } from "next/font/google";
import "./globals.css";

const rubik = Rubik({ subsets: ["hebrew", "latin"], variable: "--font-rubik", display: "swap" });
const frank = Frank_Ruhl_Libre({ subsets: ["hebrew", "latin"], weight: ["500", "700"], variable: "--font-frank", display: "swap" });

export const metadata: Metadata = {
  title: { default: "השכרת ציוד לאירועים", template: "%s · השכרת ציוד לאירועים" },
  description: "כיסאות, שולחנות, דשא, מפות, כיסויים וקשתות — עם הובלה ואיסוף עד מקום האירוע",
};

export const viewport: Viewport = {
  themeColor: "#fbf6f5",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl" className={`${rubik.variable} ${frank.variable}`}>
      <body className="min-h-dvh bg-bg antialiased">{children}</body>
    </html>
  );
}
