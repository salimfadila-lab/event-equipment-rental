import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // product image uploads go through server actions (limit enforced at 5MB in code)
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
