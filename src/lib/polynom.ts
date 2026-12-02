/**
 * Polinomial posisi Matahari/Bulan (interpolasi Lagrange) dari ephemeris `@persislabs/persis-times`.
 * t = JD − T0 (hari, UT). Sudut dalam derajat, jarak dalam KM.
 */
import {ephemeris} from "@/lib/ephemeris";
import type {Body} from "@/lib/ephemeris";

export type PolyKey = "L" | "B" | "R" | "Ra" | "Dec" | "GHA";
export type Polynomial = Record<PolyKey, number[]>;

/** Laju rotasi bumi terhadap titik Aries (derajat/hari). */
const EARTH_RATE = 360.98564736629;
const OBSERVER = {lat: 0, lon: 0, height: 0};

type Sample = {lon: number; lat: number; range: number; ra: number; dec: number; gha: number};

function sample(body: Body, jd: number): Sample {
  const e = ephemeris(body, jd, OBSERVER, "UT", "g");
  return {lon: e.lon, lat: e.lat, range: e.range, ra: e.ra, dec: e.dec, gha: e.gha};
}

/** Koefisien (a0..an) polinom Lagrange yang melewati titik-titik (x, y). */
export function lagrangePoly(points: [number, number][]): number[] {
  const n = points.length;
  const result = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    const [xi, yi] = points[i]!;
    // Basis l_i(x) = Π (x − xj)/(xi − xj), dibangun sebagai koefisien pangkat naik.
    let basis = [1];
    let denom = 1;
    for (let j = 0; j < n; j++) {
      if (j === i) {
        continue;
      }
      const xj = points[j]![0];
      const next = new Array<number>(basis.length + 1).fill(0);
      for (let k = 0; k < basis.length; k++) {
        next[k]! -= basis[k]! * xj;
        next[k + 1]! += basis[k]!;
      }
      basis = next;
      denom *= xi - xj;
    }
    for (let k = 0; k < n; k++) {
      result[k]! += (yi * basis[k]!) / denom;
    }
  }
  return result;
}

export function horner(c: number[], x: number): number {
  let r = 0;
  for (let i = c.length - 1; i >= 0; i--) {
    r = r * x + c[i]!;
  }
  return r;
}

/** Buka lompatan 360° agar deret sudut kontinu (naik). */
function unwrap(values: number[]): number[] {
  const out: number[] = [];
  for (const v of values) {
    let x = v;
    const prev = out[out.length - 1];
    if (prev !== undefined) {
      while (x < prev - 180) {
        x += 360;
      }
      while (x > prev + 180) {
        x -= 360;
      }
    }
    out.push(x);
  }
  return out;
}

export function polynomial(body: Body, T0: number, begin: number, end: number, orde: number) {
  const xs = Array.from({length: orde + 1}, (_, i) => (i / orde) * (end - begin) + begin);
  const samples = xs.map((x) => sample(body, T0 + x));
  const fit = (values: number[]) => lagrangePoly(xs.map((x, i) => [x, values[i]!]));

  // GHA berputar ±361°/hari: fit sisa setelah dikurangi rotasi bumi, lalu tambahkan lagi ke suku linier.
  const GHA = fit(unwrap(samples.map((s, i) => s.gha - EARTH_RATE * xs[i]!)));
  GHA[0] = ((GHA[0]! % 360) + 360) % 360;
  GHA[1]! += EARTH_RATE;

  const poly: Polynomial = {
    L: fit(unwrap(samples.map((s) => s.lon))),
    B: fit(samples.map((s) => s.lat)),
    R: fit(samples.map((s) => s.range)),
    Ra: fit(unwrap(samples.map((s) => s.ra))),
    Dec: fit(samples.map((s) => s.dec)),
    GHA,
  };

  // Galat maksimum terhadap ephemeris pada 10×orde titik uji.
  const keys: [PolyKey, keyof Sample, boolean][] = [
    ["L", "lon", true],
    ["B", "lat", false],
    ["R", "range", false],
    ["Ra", "ra", true],
    ["Dec", "dec", false],
    ["GHA", "gha", true],
  ];
  const err: Record<keyof Sample, number> = {lon: 0, lat: 0, range: 0, ra: 0, dec: 0, gha: 0};
  const tests = orde * 10;
  for (let i = 0; i <= tests; i++) {
    const x = (i / tests) * (end - begin) + begin;
    const s = sample(body, T0 + x);
    for (const [k, name, angle] of keys) {
      let d = horner(poly[k], x) - s[name];
      if (angle) {
        d = ((((d + 180) % 360) + 360) % 360) - 180;
      }
      err[name] = Math.max(err[name], Math.abs(d));
    }
  }
  return {poly, err};
}
