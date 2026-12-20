/** Gerbang login (env login diset, tanpa sesi): tamu hanya melihat landing, halaman tentang, & halaman privasi. */
import {expect, test} from "@playwright/test";

test("tamu di beranda melihat landing page", async ({page}) => {
  await page.goto("/");
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", {level: 1})).toContainText("Hisab & rukyat");
  // Jadwal hari ini: 8 kartu, termasuk Duha & Akhir Isya.
  const today = page.getByRole("region", {name: "Waktu shalat hari ini"}).getByRole("listitem");
  await expect(today).toHaveCount(8);
  // Hitung mundur (atau "telah tiba" selama 1 menit setelah adzan).
  await expect(page.getByText(/Menuju adzan \S+ \d\d:\d\d:\d\d|telah tiba/)).toBeVisible();
  await expect(today.filter({hasText: /^Duha/})).toContainText(/\d\d:\d\d/);
  await expect(today.filter({hasText: /^Akhir Isya/})).toContainText(/\d\d:\d\d/);
});

test("halaman fitur mengarah ke beranda dengan ?next=", async ({page}) => {
  await page.goto("/shalat?bulan=1");
  await expect(page).toHaveURL(`/?next=${encodeURIComponent("/shalat?bulan=1")}`);
  await expect(page.getByRole("heading", {level: 1})).toContainText("Hisab & rukyat");
});

test("halaman privasi tetap terbuka", async ({page}) => {
  const res = await page.goto("/privasi");
  expect(res?.status()).toBe(200);
  await expect(page).toHaveURL("/privasi");
});

test("halaman tentang terbuka untuk tamu; /about dialihkan ke /tentang", async ({page}) => {
  const res = await page.goto("/about");
  expect(res?.status()).toBe(200);
  await expect(page).toHaveURL("/tentang");
  await expect(page.getByRole("heading", {name: "Tentang Aplikasi"})).toBeVisible();
  await expect(page.getByRole("cell", {name: "@persislabs/persis-times"})).toBeVisible();
});

test("cookie sesi palsu tidak dianggap login", async ({page, context, baseURL}) => {
  await context.addCookies([{name: "falak_session", value: "bukan-sesi-sah", url: baseURL!}]);
  await page.goto("/qibla");
  await expect(page).toHaveURL(/\/\?next=%2Fqibla$/);
});
