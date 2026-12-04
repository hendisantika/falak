/** Golden test hisab (sheet QA "Verifikasi Akurasi"): kiblat, safar, hilal, ΔT, kalkulator, login. */
import {describe, expect, test} from "bun:test";

import {moonTrueLongitude} from "@/app/(app)/hilal/[month]/hilal-calc";
import {hisab} from "@/lib/hilal";
import {qiblaDirections} from "@/lib/qibla";
import {safarDistance} from "@/lib/safar";
import {safeNext} from "@/lib/safe-next";
import {evaluate} from "@/lib/sci-calc";
import {DEFAULT_SETTINGS} from "@/lib/settings";

const JKT = DEFAULT_SETTINGS.location;
const wib = (jd: number) => new Date((jd - 2440587.5) * 864e5 + 7 * 3600e3).toISOString().slice(0, 19).replace("T", " ");

describe("hisab", () => {
  test("arah kiblat & jarak Jakarta Pusat", () => {
    const q = Object.fromEntries(qiblaDirections(JKT, {y: 2026, m: 12, d: 5}, 7).map((r) => [r.method, r]));
    expect(q.spherical!.azimuth).toBeCloseTo(295.1435139, 5);
    expect(q.vincenty!.azimuth).toBeCloseTo(295.0165778, 5);
    expect(q.vincenty!.distanceKm).toBeCloseTo(7918.973, 2);
    // FB-05: jarak spherical dengan jari-jari rata-rata 6371 km (laporan QA: 7.916,84 km).
    expect(q.spherical!.distanceKm).toBeCloseTo(7916.84, 0);
  });

  test("jarak safar Jakarta → Bandung", () => {
    const r = safarDistance({name: "A", lat: JKT.lat, lon: JKT.lon}, {name: "B", lat: -6.9175, lon: 107.6191})!;
    expect(r.jarakMeter).toBeCloseTo(120115.59, 1);
    expect(r.azimutAwal).toBeCloseTo(133.5207, 3);
  });

  test("ijtimak Ramadhan 1448 dengan ΔT IERS (FLK-m06)", () => {
    const r = hisab(1448, 9, {...JKT}, 0);
    expect(wib(r.geojdIjtimak)).toBe("2027-02-06 22:56:07");
  });

  test("True Longitude Bulan = Apparent − Δψ (FLK-m09)", () => {
    const r = hisab(1448, 9, {...JKT}, 1);
    const diff = (r.moonGeo.longitudeApparent - moonTrueLongitude(r.moonGeo.longitudeTrue, r.moonGeo.longitudeApparent, r.sunsetJD)) * 3600;
    expect(diff).toBeCloseTo(12.24, 1);
  });

  test("kalkulator", () => {
    expect(evaluate("sin(170)", {mode: "deg"})).toBeCloseTo(0.17364817766693, 12);
  });
});

describe("login", () => {
  test("next hanya path internal (FLK-M05)", () => {
    for (const bad of ["/\\example.com", "/\t/example.com", "//example.com", "https://evil.com", "/x/../api/admin", "/api/auth/logout", null]) {
      expect(safeNext(bad)).toBe("/");
    }
    expect(safeNext("/shalat?y=2027&m=6")).toBe("/shalat?y=2027&m=6");
  });
});

test("gerhana penumbra bermagnitudo kecil ditandai praktis tidak teramati (QA FB-12)", async () => {
  const {isFaintPenumbral} = await import("@/lib/lunar-eclipse");
  expect(isFaintPenumbral({jenis: "PENUMBRAL", magnitudePenumbral: 0.0012})).toBe(true);
  expect(isFaintPenumbral({jenis: "PENUMBRAL", magnitudePenumbral: 0.95})).toBe(false);
  expect(isFaintPenumbral({jenis: "PARTIAL", magnitudePenumbral: 0.3})).toBe(false);
});
