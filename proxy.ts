import { NextResponse, type NextRequest } from "next/server";
import { auth, hasAuth } from "@/lib/auth/server";

// Pages that need a signed-in user. Everything else (catalog, cart, ...) is public.
// The admin role itself is checked in app/admin/layout.tsx and in every admin server action.
const PROTECTED = ["/account", "/checkout", "/admin", "/pay"];

export default async function proxy(request: NextRequest) {
  if (!hasAuth()) return NextResponse.next(); // not configured yet — pages show a setup notice

  const { pathname, search } = request.nextUrl;
  if (!PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/"))) return NextResponse.next();

  // Neon Auth middleware: refreshes the session, or redirects signed-out users to our login page.
  return auth().middleware({ loginUrl: `/login?next=${encodeURIComponent(pathname + search)}` })(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)"],
};
