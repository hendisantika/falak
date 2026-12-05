/**
 * Gerhana Matahari memakai `SolarEclipseService` dari `@persislabs/persis-times`, sama dengan
 * menu Gerhana › Gerhana Matahari di https://times2.persis.or.id.
 *
 * Gerhana diidentifikasi dengan bulan/tahun Hijriah seperti di PERSIS Times (mis. 2/1448 H).
 */
import {JulianDay, SolarEclipseService} from "@persislabs/persis-times";
import "@/lib/delta-t";
import type {
  SolarBesselianResult,
  SolarEclipseGlobalResult,
  SolarEclipseLocalResult,
} from "@persislabs/persis-times";
import {hijriDayMs, tzHours} from "@/lib/tz";

export type {SolarBesselianResult, SolarEclipseGlobalResult, SolarEclipseLocalResult};

const service = new SolarEclipseService();
const julianDay = new JulianDay();

export const PRES = 1010;
export const TEMP = 10;

export type EclipseKind = "total" | "annular" | "hybrid" | "partial";

/** Kelompok jenis gerhana (untuk filter & warna), dari teks `jenis` PERSIS Times. */
export function eclipseKind(jenis: string | null | undefined): EclipseKind {
  const j = (jenis ?? "").toLowerCase();
  if (j.includes("hybrid") || j.includes("hibrida")) {
    return "hybrid";
  }
  if (j.includes("sebagian")) {
    return "partial";
  }
  if (j.includes("cincin")) {
    return "annular";
  }
  return "total";
}

/** Label durasi fase sentral: totalitas (total), fase cincin (cincin), fase sentral (hibrida). */
export function centralDurationLabel(jenis: string | null | undefined): string {
  const kind = eclipseKind(jenis);
  return kind === "annular" ? "Durasi Fase Cincin" : kind === "hybrid" ? "Durasi Fase Sentral" : "Durasi Totalitas";
}

export const KIND_LABELS: Record<EclipseKind, string> = {
  total: "Total",
  annular: "Cincin (Annular)",
  hybrid: "Hibrida",
  partial: "Sebagian (Partial)",
};

const globalCache = new Map<string, SolarEclipseGlobalResult | null>();

/** Gerhana Matahari global pada bulan Hijriah `month`/`year`; null bila tidak ada. */
export function globalEclipse(year: number, month: number): SolarEclipseGlobalResult | null {
  const key = `${year}-${month}`;
  if (!globalCache.has(key)) {
    let r: SolarEclipseGlobalResult | null = null;
    try {
      r = service.solarEclipseGlobal({blnH: month, thnH: year});
    } catch {
      r = null;
    }
    globalCache.set(key, r?.ada ? r : null);
  }
  return globalCache.get(key)!;
}

export type GlobalEclipseItem = {year: number; month: number; result: SolarEclipseGlobalResult};

/** Semua gerhana Matahari global pada rentang tahun Hijriah (inklusif). */
export function globalEclipses(fromYear: number, toYear: number): GlobalEclipseItem[] {
  const out: GlobalEclipseItem[] = [];
  for (let y = fromYear; y <= toYear; y++) {
    for (let m = 1; m <= 12; m++) {
      const result = globalEclipse(y, m);
      if (result) {
        out.push({year: y, month: m, result});
      }
    }
  }
  return out;
}

export type Observer = {lat: number; lon: number; height: number; offset: number; timezone?: string};

/** Keadaan gerhana di lokasi pengamat; null bila tidak ada gerhana bulan itu atau tidak terlihat di lokasi. */
export function localEclipse(year: number, month: number, o: Observer): SolarEclipseLocalResult | null {
  if (!globalEclipse(year, month)) {
    return null;
  }
  try {
    const r = service.solarEclipseLocal({
      blnH: month,
      thnH: year,
      gLon: o.lon,
      gLat: o.lat,
      elev: o.height || 0,
      pres: PRES,
      temp: TEMP,
      tmZn: tzHours(o, hijriDayMs(year, month, 1)),
    });
    return r?.ada ? r : null;
  } catch {
    return null;
  }
}

/** Gerhana lokal tampak bila Matahari di atas ufuk pada salah satu kontak (seperti daftar lokal PERSIS Times). */
export function isLocalVisible(r: SolarEclipseLocalResult): boolean {
  return [r.altU1, r.altU2, r.altMx, r.altU3, r.altU4].some((v) => typeof v === "number" && v > 0);
}

/** Nilai polinom Besselian pada t jam dari t0. */
export function poly(c: number[] | null | undefined, t: number): number {
  if (!c) {
    return Number.NaN;
  }
  let r = 0;
  for (let i = c.length - 1; i >= 0; i--) {
    r = r * t + c[i]!;
  }
  return r;
}

/** Tanggal (UT) puncak gerhana: "YYYY-MM-DD". */
export function eclipseDate(r: SolarEclipseGlobalResult): string {
  const jd = r.mxUT ?? r.besselian?.jde ?? 0;
  const ms = (jd - 2440587.5) * 86400000;
  return new Date(ms).toISOString().slice(0, 10);
}

/** Cari bulan Hijriah gerhana dari tanggal Masehi (dukungan tautan lama /solar-eclipse/YYYY-MM-DD). */
export function findByDate(date: string): {year: number; month: number} | null {
  const m = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) {
    return null;
  }
  const jd = julianDay.kmjd(Number(m[3]), Number(m[2]), Number(m[1]));
  // Acuan: gerhana 12 Agustus 2026 = 2/1448 H.
  const anchor = julianDay.kmjd(12, 8, 2026);
  const k0 = 1448 * 12 + 1 + Math.round((jd - anchor) / 29.530588861);
  for (const k of [k0, k0 - 1, k0 + 1]) {
    const year = Math.floor(k / 12);
    const month = (k % 12) + 1;
    const r = globalEclipse(year, month);
    if (r && eclipseDate(r) === date) {
      return {year, month};
    }
  }
  return null;
}
