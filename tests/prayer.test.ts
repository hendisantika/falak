/** Golden test waktu shalat (sheet QA "Verifikasi Akurasi" + temuan FLK-C02, M01, M02, m04). */
import {describe, expect, test} from "bun:test";

import {prayerSchedule} from "@/lib/prayer";
import {DEFAULT_SETTINGS} from "@/lib/settings";
import type {LocationSetting} from "@/lib/settings";

const P = DEFAULT_SETTINGS.prayer;
const times = (loc: LocationSetting, y: number, m: number, d: number, prayer = P) =>
  Object.fromEntries(prayerSchedule({year: y, month: m, day: d}, loc, prayer).map((r) => [r.key, r.hhmm]));
const at = (p: Partial<LocationSetting>): LocationSetting => ({...DEFAULT_SETTINGS.location, id: 0, ...p});

describe("waktu shalat", () => {
  test("Jakarta Pusat 5 Des 2026 sama dengan PERSIS Times", () => {
    expect(times(DEFAULT_SETTINGS.location, 2026, 12, 5)).toMatchObject({
      subuh: "04:06",
      syuruk: "05:27",
      duha: "05:42",
      zuhur: "11:45",
      asar: "15:11",
      magrib: "17:59",
      isya: "19:14",
    });
  });

  test("zona UTC+0 tidak jatuh ke UTC+7 (FLK-C02)", () => {
    const london = at({name: "London", lat: 51.5074, lon: -0.1278, timezone: "Europe/London", offset: 0});
    expect(times(london, 2026, 12, 5)).toMatchObject({subuh: "05:35", syuruk: "07:46", zuhur: "11:53", asar: "13:37", magrib: "15:54", isya: "17:57"});
  });

  test("offset negatif (New York) dihitung di zona lokal", () => {
    const ny = at({name: "New York", lat: 40.7128, lon: -74.006, timezone: "America/New_York", offset: -300});
    const t = times(ny, 2026, 12, 5);
    expect(t.zuhur.startsWith("11:")).toBe(true);
  });

  test("DST: Berlin Juni memakai CEST (FLK-M01)", () => {
    const berlin = at({name: "Berlin", lat: 52.52, lon: 13.405, timezone: "Europe/Berlin", offset: 60});
    expect(times(berlin, 2027, 6, 21)).toMatchObject({zuhur: "13:10", asar: "17:35", magrib: "21:35"});
    expect(times(berlin, 2027, 1, 21).zuhur).toBe("12:19");
  });

  test("lintang tinggi: tanpa pengganti '-', dengan pengganti terisi (FLK-M02)", () => {
    const berlin = at({lat: 52.52, lon: 13.405, timezone: "Europe/Berlin", offset: 60});
    const none = prayerSchedule({year: 2027, month: 6, day: 21}, berlin, P);
    expect(none.find((r) => r.key === "subuh")).toMatchObject({hhmm: "-", substitute: false});
    expect(none.find((r) => r.key === "subuh")?.note).toContain("20°");
    for (const rule of ["aqrab", "nisf", "sabu", "angle"] as const) {
      const rows = prayerSchedule({year: 2027, month: 6, day: 21}, berlin, {...P, highLatitude: rule});
      for (const key of ["subuh", "isya", "nisfuLail"]) {
        expect(rows.find((r) => r.key === key)).toMatchObject({substitute: true});
        expect(rows.find((r) => r.key === key)?.hhmm).not.toBe("-");
      }
    }
  });

  test("pengganti lintang tinggi tidak mengubah lokasi tropis", () => {
    expect(times(DEFAULT_SETTINGS.location, 2026, 12, 5, {...P, highLatitude: "aqrab"})).toEqual(times(DEFAULT_SETTINGS.location, 2026, 12, 5));
  });

  test("ISNA memakai 15° (FLK-m03)", () => {
    const isna = times(DEFAULT_SETTINGS.location, 2026, 12, 5, {...P, method: "Islamic Society of North America"});
    const mwl = times(DEFAULT_SETTINGS.location, 2026, 12, 5, {...P, method: "Muslim World League"});
    expect(isna.subuh > mwl.subuh).toBe(true);
  });

  test("pilihan Duha (FB-02)", () => {
    const duha = (d: typeof P.duha) => times(DEFAULT_SETTINGS.location, 2026, 12, 5, {...P, duha: d}).duha;
    expect([duha("syuruk15"), duha("alt35"), duha("alt45"), duha("quarter")]).toEqual(["05:42", "05:46", "05:50", "08:34"]);
  });
});
