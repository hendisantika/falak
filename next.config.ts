import {execSync} from "node:child_process";

import type { NextConfig } from "next";

import pkg from "./package.json" with {type: "json"};

/** Hash commit pendek saat build: dari Vercel, atau git lokal; kosong bila tidak tersedia. */
function commitSha(): string {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  if (sha) {
    return sha.slice(0, 7);
  }
  try {
    return execSync("git rev-parse --short=7 HEAD", {stdio: ["ignore", "pipe", "ignore"]}).toString().trim();
  } catch {
    return "";
  }
}

const nextConfig: NextConfig = {
  /* config options here */
  // Disuntik saat build untuk footer: tahun © (copyright-year.tsx) dan versi SemVer + commit (app-version.tsx).
  env: {BUILD_YEAR: String(new Date().getFullYear()), APP_VERSION: pkg.version, APP_COMMIT: commitSha()},
  cacheComponents: true,
  // Header keamanan untuk semua respons. CSP sengaja minimal (tanpa membatasi skrip) agar tidak merusak
  // skrip inline Next.js, peta, dan analitik; yang dikunci: pembingkaian, <base>, dan plugin.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'"},
          {key: "X-Frame-Options", value: "SAMEORIGIN"},
          {key: "X-Content-Type-Options", value: "nosniff"},
          {key: "Referrer-Policy", value: "strict-origin-when-cross-origin"},
          {
            key: "Permissions-Policy",
            value: "geolocation=(self), camera=(), microphone=(), payment=(), usb=(), browsing-topics=()",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [{source: "/about", destination: "/tentang", permanent: true}];
  },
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
