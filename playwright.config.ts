/**
 * Test E2E (Playwright) terhadap build produksi (`next build` lebih dulu).
 * - Proyek "app": server tanpa env login → seluruh fitur terbuka (perilaku bawaan proxy.ts), jam browser dipatok.
 * - Proyek "gate": server dengan env login palsu (tanpa Google & database) untuk menguji gerbang login.
 * Tidak ada jalan pintas login di kode aplikasi.
 */
import {defineConfig, devices} from "@playwright/test";

const APP_PORT = 3100;
const GATE_PORT = 3101;
const start = (port: number) => `node node_modules/next/dist/bin/next start -p ${port}`;

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {...devices["Desktop Chrome"], locale: "id-ID", timezoneId: "Asia/Jakarta", trace: "retain-on-failure"},
  projects: [
    {name: "app", testMatch: "app.e2e.ts", use: {baseURL: `http://localhost:${APP_PORT}`}},
    {name: "gate", testMatch: "gate.e2e.ts", use: {baseURL: `http://localhost:${GATE_PORT}`}},
  ],
  webServer: [
    {
      command: start(APP_PORT),
      url: `http://localhost:${APP_PORT}/privasi`,
      reuseExistingServer: false,
      env: {GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "", SESSION_PASSWORD: "", DATABASE_URL: ""},
    },
    {
      command: start(GATE_PORT),
      url: `http://localhost:${GATE_PORT}/privasi`,
      reuseExistingServer: false,
      env: {
        GOOGLE_CLIENT_ID: "e2e-client-id",
        GOOGLE_CLIENT_SECRET: "e2e-client-secret",
        SESSION_PASSWORD: "e2e-session-password-yang-panjangnya-32-karakter-lebih",
        DATABASE_URL: "postgres://e2e:e2e@127.0.0.1:9/e2e",
      },
    },
  ],
});
