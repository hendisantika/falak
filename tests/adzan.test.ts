import {describe, expect, test} from "bun:test";

import {ADZAN_PRAYERS, DEFAULT_ADZAN, EARLY_ADZAN_MINUTES, adzanSrc, earlyAdzanTime, voicesFor} from "@/lib/adzan";

describe("adzan awal", () => {
  test("diputar 90 menit sebelum Subuh", () => {
    expect(EARLY_ADZAN_MINUTES).toBe(90);
    const subuh = Date.UTC(2026, 11, 19, 21, 7); // 04:07 WIB
    expect(new Date(earlyAdzanTime(subuh)).toISOString()).toBe("2026-12-19T19:37:00.000Z"); // 02:37 WIB
  });

  test("bawaan tanpa suara", () => {
    expect(adzanSrc(DEFAULT_ADZAN, "awal")).toBeNull();
  });
});

describe("rekaman Fajr", () => {
  test("hanya tersedia untuk adzan awal", () => {
    for (const p of ADZAN_PRAYERS) {
      expect(voicesFor(p).some((v) => v.id === "fajr")).toBe(p === "awal");
    }
  });

  test("pilihan tersimpan Fajr di waktu shalat dianggap tanpa suara", () => {
    const setting = {...DEFAULT_ADZAN, voices: {...DEFAULT_ADZAN.voices, awal: "fajr", subuh: "fajr"}};
    expect(adzanSrc(setting, "awal")).toBe("/adzan/fajr.mp3");
    expect(adzanSrc(setting, "subuh")).toBeNull();
  });

  test("rekaman lain bisa dipakai untuk semua waktu", () => {
    for (const p of ADZAN_PRAYERS) {
      expect(voicesFor(p).map((v) => v.id)).toEqual(expect.arrayContaining(["masjidil-haram", "dammam", "mesir"]));
    }
  });
});
