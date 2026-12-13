import "server-only";
import { connection } from "next/server";
import { createNeonAuth } from "@neon/auth/next/server";

/** True when Neon Auth is configured (NEON_AUTH_BASE_URL from `neon deploy`, cookie secret from the app). */
export function hasAuth() {
  return Boolean(process.env.NEON_AUTH_BASE_URL && process.env.NEON_AUTH_COOKIE_SECRET);
}

type NeonAuth = ReturnType<typeof createNeonAuth>;
const g = globalThis as unknown as { __neonAuth?: NeonAuth };

/**
 * Neon Auth (Managed Better Auth) server instance. Created lazily so the app still runs in preview mode
 * when Auth isn't configured (createNeonAuth throws without a 32+ character cookie secret).
 */
export function auth(): NeonAuth {
  if (!g.__neonAuth) {
    g.__neonAuth = createNeonAuth({
      baseUrl: process.env.NEON_AUTH_BASE_URL!,
      cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
    });
  }
  return g.__neonAuth;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

/** The signed-in user, or null. Safe to call in preview mode. */
export async function getUser(): Promise<SessionUser | null> {
  if (!hasAuth()) return null;
  await connection(); // session-dependent: render per request (never prerender a signed-out page)
  const { data: session } = await auth().getSession();
  const u = session?.user;
  return u ? { id: u.id, email: u.email, name: u.name } : null;
}

/** Short-lived JWT for the signed-in user, sent to the Neon Data API so row-level security sees them. */
export async function getAccessToken(): Promise<string | null> {
  if (!hasAuth()) return null;
  await connection();
  // token() is a Better Auth server method the installed SDK types loosely; its result is { data: { token } }.
  const api = auth() as unknown as { token: () => Promise<{ data?: { token?: string } | null }> };
  const { data } = await api.token();
  return data?.token ?? null;
}
