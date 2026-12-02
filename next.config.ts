import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Tahun saat build untuk teks © di footer (lihat src/components/copyright-year.tsx).
  env: {BUILD_YEAR: String(new Date().getFullYear())},
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
