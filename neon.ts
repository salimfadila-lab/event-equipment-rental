import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Declare your Neon services here
  auth: true,
  // Supabase-compatible REST API (PostgREST) over this branch, verified with Neon Auth JWTs.
  // The app keeps its existing `.from()` / `.rpc()` queries and row-level security.
  dataApi: true,
  // Product and category images uploaded from the admin panel. Public read so <img> can load them;
  // writes need the branch credential (server only).
  buckets: {
    "product-images": { access: "public_read" },
  },
  // Branch policy: per-branch tuning
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    if (!branch.exists) {
      // New non-default branches: auto-expire
      // Run `neon checkout <name>` to create a new branch with these settings
      return { ttl: "7d" };
    }
    // Existing branch: no changes
    return {};
  },
});
