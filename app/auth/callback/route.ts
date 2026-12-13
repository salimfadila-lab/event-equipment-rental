import { NextResponse, type NextRequest } from "next/server";

/**
 * Kept for old email links. Neon Auth handles verification through /api/auth, so this only
 * forwards to the requested page.
 */
export async function GET(req: NextRequest) {
  const next = req.nextUrl.searchParams.get("next") ?? "/";
  const dest = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return NextResponse.redirect(new URL(dest, req.url));
}
