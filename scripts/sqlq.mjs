// Tiny helper: run SQL against Neon (unpooled) and print rows. Usage: node scripts/sqlq.mjs "<sql>"
import { config } from "dotenv";
import { Pool } from "@neondatabase/serverless";
config({ path: ".env.local", quiet: true });
const pool = new Pool({ connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL });
try {
  const res = await pool.query(process.argv[2]);
  for (const r of [].concat(res)) if (r.rows?.length) console.table(r.rows);
} finally {
  await pool.end();
}
