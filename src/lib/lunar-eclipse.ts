/**
 * Gerhana Bulan memakai `LunarEclipseService` dari `@persislabs/persis-times`, sama dengan menu
 * Gerhana → Gerhana Bulan Global/Lokal di PERSIS Times. Semua waktu kontak dalam JD (UT).
 */
import {LunarEclipseService} from "@persislabs/persis-times";
import "@/lib/delta-t";
import type {LunarBesselianResult, LunarEclipseGlobalResult, LunarEclipseLocalResult} from "@persislabs/persis-times";

import moment from "@/lib/moment";
import {hijriDayMs, tzHours} from "@/lib/tz";

export type {LunarBesselianResult, LunarEclipseGlobalResult, LunarEclipseLocalResult};

const service = new LunarEclipseService();

/** Tekanan & suhu standar PERSIS Times. */
export const PRES = 1010;
export const TEMP = 10;

export type LunarKind = "total" | "partial" | "penumbral";

export function lunarKind(jenis: string | null | undefined): LunarKind {
  const j = (jenis ?? "").toUpperCase();
  if (j.includes("TOTAL")) {
    return "total";
  }
  if (j.includes("SEBAGIAN") || j.includes("PARTIAL")) {
    return "partial";
  }
  return "penumbral";
}

export const LUNAR_KIND_LABELS: Record<LunarKind, string> = {
  total: "Total",
  partial: "Sebagian (Partial)",
  penumbral: "Penumbra (Penumbral)",
};

/** Keterangan fikih untuk gerhana penumbra (ditampilkan di daftar & detail gerhana). */
export const PENUMBRAL_NOTE =
  "Pada gerhana Bulan penumbra tidak ada syariat ibadah gerhana (shalat khusuf), karena Bulan hanya sedikit meredup dan tidak tampak tergerhanai secara kasatmata.";

/**
 * Di bawah magnitudo penumbra ±0,6 peredupan Bulan umumnya tidak tampak oleh mata telanjang,
 * walaupun Bulan di atas ufuk ("Terlihat" hanya berarti posisinya di atas ufuk).
 */
export const FAINT_PENUMBRAL_MAGNITUDE = 0.6;

export const FAINT_PENUMBRAL_NOTE = `Magnitudo penumbra di bawah ±${String(FAINT_PENUMBRAL_MAGNITUDE).replace(".", ",")}: peredupan Bulan praktis tidak teramati dengan mata telanjang.`;

/** Gerhana penumbra yang praktis tidak teramati (magnitudo penumbra < 0,6). */
export function isFaintPenumbral(r: {jenis?: string | null; magnitudePenumbral?: number | null}): boolean {
  return lunarKind(r.jenis) === "penumbral" && (r.magnitudePenumbral ?? 0) < FAINT_PENUMBRAL_MAGNITUDE;
}

export type LunarContact = "p1" | "u1" | "u2" | "mx" | "u3" | "u4" | "p4";

/** Urutan & label kontak seperti PERSIS Times. */
export const LUNAR_CONTACTS: {key: LunarContact; label: string; alt: string; azm: string}[] = [
  {key: "p1", label: "P1 · Penumbra mulai", alt: "altP1", azm: "azmP1"},
  {key: "u1", label: "U1 · Umbra mulai", alt: "altU1", azm: "azmU1"},
  {key: "u2", label: "U2 · Totalitas mulai", alt: "altU2", azm: "azmU2"},
  {key: "mx", label: "MX · Puncak gerhana", alt: "altMx", azm: "azmMx"},
  {key: "u3", label: "U3 · Totalitas akhir", alt: "altU3", azm: "azmU3"},
  {key: "u4", label: "U4 · Umbra akhir", alt: "altU4", azm: "azmU4"},
  {key: "p4", label: "P4 · Penumbra akhir", alt: "altP4", azm: "azmP4"},
];

const globalCache = new Map<string, LunarEclipseGlobalResult | null>();

/** Gerhana Bulan global pada bulan Hijriah `month`/`year`; null bila tidak ada. */
export function globalLunar(year: number, month: number): LunarEclipseGlobalResult | null {
  const key = `${year}-${month}`;
  if (!globalCache.has(key)) {
    let r: LunarEclipseGlobalResult | null = null;
    try {
      r = service.lunarEclipseGlobal({blnH: month, thnH: year});
    } catch {
      r = null;
    }
    globalCache.set(key, r?.isValid && r.mx ? r : null);
  }
  return globalCache.get(key)!;
}

export type LunarItem = {year: number; month: number; result: LunarEclipseGlobalResult};

/** Semua gerhana Bulan pada rentang tahun Hijriah (inklusif). */
export function globalLunars(fromYear: number, toYear: number): LunarItem[] {
  const out: LunarItem[] = [];
  for (let y = fromYear; y <= toYear; y++) {
    for (let m = 1; m <= 12; m++) {
      const result = globalLunar(y, m);
      if (result) {
        out.push({year: y, month: m, result});
      }
    }
  }
  return out;
}

export type Observer = {lat: number; lon: number; height: number; offset: number; timezone?: string};

/** Gerhana Bulan di lokasi pengamat (kontak + azimut/altitude Bulan toposentrik); null bila tidak ada gerhana. */
export function localLunar(year: number, month: number, o: Observer): LunarEclipseLocalResult | null {
  if (!globalLunar(year, month)) {
    return null;
  }
  try {
    const r = service.lunarEclipseLocal({
      blnH: month,
      thnH: year,
      gLon: o.lon,
      gLat: o.lat,
      elev: o.height || 0,
      pres: PRES,
      temp: TEMP,
      tmZn: tzHours(o, hijriDayMs(year, month, 14)),
    });
    return r?.isValid ? r : null;
  } catch {
    return null;
  }
}

/** Tampak di lokasi bila Bulan di atas ufuk pada salah satu kontak (seperti daftar Gerhana Bulan Lokal PERSIS Times). */
export function isLunarVisible(r: LunarEclipseLocalResult): boolean {
  const rec = r as unknown as Record<string, number | null | undefined>;
  return LUNAR_CONTACTS.some((c) => {
    const v = rec[c.alt];
    return typeof v === "number" && v > 0;
  });
}

function jdToMs(jd: number) {
  return Math.round(((jd - 2440587.5) * 86400000) / 100) * 100;
}

/** Tanggal (UT) puncak gerhana: "YYYY-MM-DD". */
export function lunarDate(r: LunarEclipseGlobalResult): string {
  return new Date(jdToMs(r.mx ?? 0)).toISOString().slice(0, 10);
}

/** Rentang tanggal P1–P4 seperti PERSIS Times: "Ahad, 31 Desember 2028", "20 – 21 Februari 2027", "31 Desember 2028 – 1 Januari 2029". */
export function lunarDateRange(r: {p1?: number | null; p4?: number | null; mx?: number | null}, offsetMinutes = 0): string {
  const a = moment(jdToMs(r.p1 ?? r.mx ?? 0)).utcOffset(offsetMinutes);
  const b = moment(jdToMs(r.p4 ?? r.mx ?? 0)).utcOffset(offsetMinutes);
  if (a.isSame(b, "day")) {
    return a.format("dddd, D MMMM YYYY");
  }
  if (a.isSame(b, "month")) {
    return `${a.format("D")} – ${b.format("D MMMM YYYY")}`;
  }
  if (a.isSame(b, "year")) {
    return `${a.format("D MMMM")} – ${b.format("D MMMM YYYY")}`;
  }
  return `${a.format("D MMMM YYYY")} – ${b.format("D MMMM YYYY")}`;
}
