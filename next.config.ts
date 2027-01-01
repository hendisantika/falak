import {execSync} from "node:child_process";

import type { NextConfig } from "next";

import pkg from "./package.json" with {type: "json"};

/** Build untuk VPS (Docker): `NEXT_OUTPUT=standalone` → `.next/standalone` berisi server.js + dependensi minimal. */
const standalone = process.env.NEXT_OUTPUT === "standalone";

/** Hash commit pendek saat build: dari Vercel, build arg Docker, atau git lokal; kosong bila tidak tersedia. */
function commitSha(): string {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA || process.env.GIT_COMMIT_SHA;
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
  // VERCEL_ANALYTICS: @vercel/analytics hanya berfungsi di Vercel; di VPS tidak dipasang (skripnya 404).
  env: {
    BUILD_YEAR: String(new Date().getFullYear()),
    APP_VERSION: pkg.version,
    APP_COMMIT: commitSha(),
    VERCEL_ANALYTICS: standalone ? "" : "1",
  },
  ...(standalone ? {output: "standalone" as const} : {}),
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
