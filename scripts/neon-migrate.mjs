// Applies the database schema to Neon Postgres.
// Runs neon/compat.sql, every file in supabase/migrations/ in order, supabase/seed.sql, then neon/migrations/.
// Run `neon deploy` first: Neon Auth and the Data API create the auth schema and roles these files use.
// Each file is applied once (tracked in public._migrations) inside its own transaction.
// Uses the direct (unpooled) connection, as Neon recommends for migrations, over the Neon
// serverless driver (WebSocket on port 443), which also works where outbound port 5432 is blocked.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { config } from "dotenv";
import { Pool } from "@neondatabase/serverless";

config({ path: ".env.local" });
config({ path: ".env" });

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL_UNPOOLED / DATABASE_URL is not set. Run `neon deploy` (or `neon env pull`) first.");
  process.exit(1);
}

const files = [
  "neon/compat.sql",
  ...readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort().map((f) => join("supabase/migrations", f)),
  "supabase/seed.sql",
  ...readdirSync("neon/migrations").filter((f) => f.endsWith(".sql")).sort().map((f) => join("neon/migrations", f)),
];

const pool = new Pool({ connectionString: url });
const client = await pool.connect();
try {
  await client.query("create table if not exists public._migrations (name text primary key, applied_at timestamptz not null default now())");
  const { rows } = await client.query("select name from public._migrations");
  const done = new Set(rows.map((r) => r.name));
  for (const file of files) {
    const name = file.replaceAll("\\", "/");
    if (done.has(name)) {
      console.log(`skip   ${name}`);
      continue;
    }
    await client.query("begin");
    try {
      let text = readFileSync(file, "utf8");
      // Supabase migrations: Neon owns the `auth` schema, so use the supa_auth stand-ins (neon/compat.sql).
      if (name.startsWith("supabase/")) text = text.replace(/\bauth\.(users|uid\(\))/g, "supa_auth.$1");
      await client.query(text);
      await client.query("insert into public._migrations(name) values ($1)", [name]);
      await client.query("commit");
      console.log(`apply  ${name}`);
    } catch (err) {
      await client.query("rollback");
      console.error(`failed ${name}: ${err.message}`);
      process.exitCode = 1;
      break;
    }
  }
  // The Neon Data API (PostgREST) caches the schema: tell it to reload after changes.
  await client.query("notify pgrst, 'reload schema'");
} finally {
  client.release();
  await pool.end();
}
