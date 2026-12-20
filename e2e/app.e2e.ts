/** Alur utama dengan setting bawaan (Jakarta Pusat) dan jam dipatok 5 Desember 2026 08.00 WIB. */
import {expect, test} from "@playwright/test";
import type {Page} from "@playwright/test";

const NOW = new Date("2026-12-05T01:00:00Z");

/** Gagal bila halaman melempar error JavaScript. */
function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test.beforeEach(async ({page}) => {
  await page.clock.setFixedTime(NOW);
});

const ROUTES = [
  "/",
  "/shalat",
  "/calendar",
  "/convert",
  "/masehi",
  "/hilal",
  "/qibla",
  "/safar",
  "/sun",
  "/moon",
  "/ephemeris",
  "/celestial-sphere",
  "/compare",
  "/julian-day",
  "/calc",
  "/lunar-eclipse",
  "/solar-eclipse",
  "/setting",
  "/privasi",
  "/tentang",
];

for (const route of ROUTES) {
  test(`halaman ${route} tampil tanpa error`, async ({page}) => {
    const errors = trackErrors(page);
    const res = await page.goto(route);
    expect(res?.status()).toBe(200);
    await expect(page.locator("main")).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });
}

test("beranda: jadwal hari ini sama dengan PERSIS Times", async ({page}) => {
  await page.goto("/");
  const list = page.locator("section[aria-label='Hari ini'] ul");
  for (const [label, time] of [["Subuh", "04:06"], ["Zuhur", "11:45"], ["Asar", "15:11"], ["Magrib", "17:59"], ["Isya", "19:14"]]) {
    await expect(list.locator("li").filter({hasText: new RegExp(`^${label}`)})).toContainText(time);
  }
  // Duha setelah Syuruq, Akhir Isya setelah Isya.
  const labels = (await list.locator("li > div:first-child").allTextContents()).map((t) => t.replace(/[·(].*/, "").trim());
  expect(labels).toEqual(["Subuh", "Syuruq", "Duha", "Zuhur", "Asar", "Magrib", "Isya", "Akhir Isya"]);
});

test("waktu shalat: baris 5 Desember 2026", async ({page}) => {
  await page.goto("/shalat");
  const row = page.getByLabel(/Jadwal waktu shalat/).getByRole("row", {name: "05", exact: true});
  await expect(row).toContainText("04:06");
  await expect(row).toContainText("19:14");
});

test("kiblat: Vincenty sebagai jarak acuan (FB-05)", async ({page}) => {
  await page.goto("/qibla");
  const table = page.getByLabel("Arah dan jarak kiblat per metode");
  await expect(table.getByRole("row", {name: /Vincenty/})).toContainText("295°00'59");
  await expect(table.getByRole("row", {name: /Vincenty/})).toContainText("jarak acuan");
  await expect(table.getByRole("row", {name: /Spherical/})).toContainText("7.916,8");
});

test("gerhana Bulan: penumbra 0,0012 praktis tidak teramati (FB-12)", async ({page}) => {
  await page.goto("/lunar-eclipse");
  const row = page.getByRole("row", {name: /Shafar 1449/});
  await expect(row).toContainText("0.0012");
  await expect(row).toContainText("praktis tidak teramati");
});

test("konversi: tahun Masehi 1 tidak membuat halaman macet (FLK-C01)", async ({page}) => {
  const errors = trackErrors(page);
  await page.goto("/convert");
  const year = page.getByLabel("Tahun").first();
  await year.fill("1");
  await year.press("Tab");
  // Halaman tetap responsif: field lain masih bisa diisi.
  await page.getByLabel("Tanggal").first().fill("2");
  await expect(page.getByLabel("Tanggal").first()).toHaveValue("2");
  expect(errors).toEqual([]);
});

test("setting: latitude di luar rentang ditolak dan Simpan nonaktif", async ({page}) => {
  await page.goto("/setting");
  const lat = page.getByLabel("Latitude");
  await lat.fill("95");
  await lat.press("Tab");
  await expect(page.getByText("Latitude harus antara -90 dan 90.")).toBeVisible();
  await expect(page.getByRole("button", {name: "Simpan"}).first()).toBeDisabled();
});

test("Web Worker: rashdul kiblat & antipoda serta rashdul Bulan terisi", async ({page}) => {
  const errors = trackErrors(page);
  await page.goto("/qibla");
  const years = page.getByLabel("Rashdul kiblat dan antipoda").getByRole("row");
  await expect(years).toHaveCount(6); // header + 5 tahun
  await expect(page.getByLabel("Rashdul kiblat dan antipoda")).toContainText("2026");
  // Semua tahun selesai dihitung di worker (baris tampil satu per satu).
  await expect(page.getByLabel("Rashdul kiblat dan antipoda")).not.toContainText("Menghitung", {timeout: 15_000});
  await expect(page.getByLabel("Rashdul kiblat dan antipoda").getByRole("row").nth(1)).toContainText("Mei 2026");
  await expect(page.getByLabel("Rashdul kiblat Bulan 2026").getByRole("row").nth(1)).toBeVisible();
  expect(errors).toEqual([]);
});

test("tema PERSIS Times bawaan; Falak dipilih, tersimpan, dan bisa dikembalikan", async ({page}) => {
  await page.goto("/setting");
  const html = page.locator("html");
  // Tanpa pilihan tersimpan: PERSIS Times, sidebar langsung putih.
  await expect(html).toHaveAttribute("data-theme", "persis");
  await expect(page.locator("aside").first()).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(page.getByRole("radio", {name: /^PERSIS Times/})).toHaveAttribute("aria-checked", "true");
  await page.getByRole("radio", {name: /^Falak/}).click();
  await expect(html).toHaveAttribute("data-theme", "falak");
  await page.goto("/qibla");
  // Dipasang skrip <head> sebelum render.
  await expect(html).toHaveAttribute("data-theme", "falak");
  await expect(page.locator("aside").first()).not.toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.goto("/setting");
  await page.getByRole("radio", {name: /^PERSIS Times/}).click();
  await expect(html).toHaveAttribute("data-theme", "persis");
});

test("tema Otomatis mengikuti mode terang/gelap perangkat", async ({page}) => {
  await page.emulateMedia({colorScheme: "light"});
  await page.goto("/setting");
  const html = page.locator("html");
  await page.getByRole("radiogroup", {name: "Tema tampilan"}).getByRole("radio", {name: /^Otomatis/}).click();
  await expect(html).toHaveAttribute("data-theme", "persis");
  // Mode perangkat berganti saat halaman terbuka.
  await page.emulateMedia({colorScheme: "dark"});
  await expect(html).toHaveAttribute("data-theme", "dark");
  // Dimuat ulang dalam mode gelap: skrip <head> langsung memasang Gelap.
  await page.goto("/convert");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(7, 13, 24)");
  await page.emulateMedia({colorScheme: "light"});
  await expect(html).toHaveAttribute("data-theme", "persis");
});

test("lokasi Otomatis mengambil koordinat perangkat, Manual kembali ke form", async ({page, context}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({latitude: -6.9175, longitude: 107.6191});
  // Layanan luar (nama tempat & elevasi) dimatikan: tes tetap jalan tanpa internet.
  await page.route(/photon\.komoot\.io|open-meteo\.com/, (route) => route.abort());
  await page.goto("/setting");
  const modes = page.getByRole("radiogroup", {name: "Cara menentukan lokasi"});
  await expect(modes.getByRole("radio", {name: /^Manual/})).toHaveAttribute("aria-checked", "true");
  await modes.getByRole("radio", {name: /^Otomatis/}).click();
  await expect(modes.getByRole("radio", {name: /^Otomatis/})).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("-6.917500, 107.619100")).toBeVisible();
  await expect(page.getByRole("combobox", {name: "Cari tempat"})).toHaveCount(0);
  await modes.getByRole("radio", {name: /^Manual/}).click();
  await expect(page.getByRole("combobox", {name: "Cari tempat"})).toBeVisible();
});

test("Bola Langit tidak me-render terus-menerus saat diam", async ({page}) => {
  await page.clock.install({time: NOW});
  await page.addInitScript(() => {
    const w = window as unknown as {__raf: number};
    w.__raf = 0;
    const orig = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => {
      w.__raf++;
      return orig(cb);
    };
  });
  await page.goto("/celestial-sphere");
  await expect(page.locator("canvas").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.clock.runFor(3000);
  const before = await page.evaluate(() => (window as unknown as {__raf: number}).__raf);
  await page.clock.runFor(2000);
  const after = await page.evaluate(() => (window as unknown as {__raf: number}).__raf);
  expect(after - before).toBe(0);
});

test("tema Gelap: latar gelap & komponen HeroUI ikut gelap", async ({page}) => {
  await page.goto("/setting");
  await page.getByRole("radio", {name: /^Gelap/}).click();
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.goto("/convert");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(7, 13, 24)");
  // Judul halaman (text-malam) harus terang di latar gelap.
  await expect(page.getByRole("heading", {level: 1})).toHaveCSS("color", "rgb(227, 235, 231)");
  await page.goto("/setting");
  await page.getByRole("radio", {name: /^PERSIS Times/}).click();
  await expect(html).toHaveAttribute("data-theme", "persis");
});
