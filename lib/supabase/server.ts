import "server-only";
import { PostgrestClient } from "@supabase/postgrest-js";
import { getAccessToken, getUser } from "@/lib/auth/server";
import { sql } from "@/lib/db";

// The app's data queries keep the Supabase query-builder API (`.from()`, `.rpc()`), but now go to the
// Neon Data API (PostgREST) on the same Neon branch. Requests carry the signed-in user's Neon Auth JWT,
// so the row-level-security policies (auth.uid()) apply exactly as they did on Supabase.

/** Data API client bound to the current user's session (RLS applies). */
export async function createClient() {
  const token = await getAccessToken();
  return new PostgrestClient(process.env.NEON_DATA_API_URL!, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

export type DataClient = Awaited<ReturnType<typeof createClient>>;

/**
 * Profile row for a Neon Auth user, created on first use. Runs as the database owner (server only),
 * keyed by the id from the verified session, never from user input.
 */
export async function ensureProfile(user: { id: string; email: string; name: string }, phone?: string): Promise<Profile | null> {
  const [profile] = await sql<Profile>(
    `insert into profiles(id, full_name, phone, email) values ($1, $2, coalesce($3, ''), $4)
     on conflict (id) do update set phone = case when $3 is null or profiles.phone <> '' then profiles.phone else $3 end
     returning id, full_name, phone, email, role`,
    [user.id, user.name ?? "", phone ?? null, user.email ?? ""],
  );
  return profile ?? null;
}

export async function getSessionProfile() {
  const user = await getUser();
  const supabase = await createClient();
  if (!user) return { supabase, user: null, profile: null };
  const profile = await ensureProfile(user);
  return { supabase, user, profile };
}

export interface Profile {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  role: "customer" | "admin";
}
