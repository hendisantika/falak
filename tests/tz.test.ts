import {describe, expect, test} from "bun:test";

import {noonUtc, tzMinutes, zoneLabel, zoneOffsetAt} from "@/lib/tz";

describe("zona waktu", () => {
  test("offset 0 sah, hanya nilai kosong yang jatuh ke WIB", () => {
    expect(tzMinutes({offset: 0})).toBe(0);
    expect(tzMinutes({offset: undefined})).toBe(420);
    expect(tzMinutes({offset: 330, timezone: ""})).toBe(330);
  });

  test("offset per tanggal dari zona IANA", () => {
    expect(zoneOffsetAt("Europe/Berlin", noonUtc(2027, 1, 15))).toBe(60);
    expect(zoneOffsetAt("Europe/Berlin", noonUtc(2027, 6, 15))).toBe(120);
    expect(zoneOffsetAt("Asia/Kolkata", 0)).toBe(330);
    expect(zoneOffsetAt("Bukan/Zona", 0)).toBeNull();
    expect(tzMinutes({offset: 60, timezone: "Bukan/Zona"})).toBe(60);
  });

  test("label zona", () => {
    expect([zoneLabel(420), zoneLabel(0), zoneLabel(-300), zoneLabel(330)]).toEqual(["UTC+7", "UTC+0", "UTC−5", "UTC+5:30"]);
  });
});
