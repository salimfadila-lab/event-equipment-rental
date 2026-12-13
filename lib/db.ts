import "server-only";
import { Pool, types } from "@neondatabase/serverless";

// numeric (prices) → JS number, matching what the Supabase client returned.
types.setTypeParser(types.builtins.NUMERIC, (v: string | null) => (v === null ? null : Number(v)));
// date → 'YYYY-MM-DD' string instead of a local-time Date.
types.setTypeParser(types.builtins.DATE, (v: string) => v);

/** True when Neon Postgres is configured (DATABASE_URL pulled by `neon deploy` / `neon env pull`). */
export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL);
}

// Neon serverless driver: same API as node-postgres, but talks to Neon over WebSocket (port 443),
// so it works on serverless/edge hosts and on networks that block outbound 5432. DATABASE_URL is
// Neon's pooled (-pooler) endpoint, the right one for app traffic. One Pool is reused across
// requests; kept on globalThis so dev-mode hot reloads don't open a new pool each time.
const g = globalThis as unknown as { __neonPool?: Pool };

export function db(): Pool {
  if (!g.__neonPool) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    g.__neonPool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10, idleTimeoutMillis: 30_000 });
  }
  return g.__neonPool;
}

export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const { rows } = await db().query(text, params);
  return rows as T[];
}
