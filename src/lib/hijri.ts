/**
 * Kalender Hijriah memakai `CalendarService` dari `@persislabs/persis-times`, sama dengan
 * Almanak di https://times.persis.or.id (kriteria MABIMS, Wujudul Hilal, Turki/KHGT, Ummul Qura).
 *
 * Semua tanggal sipil dinyatakan sebagai JDN (Julian Day Number, hari yang berawal tengah malam
 * dan bernilai bulat pada pukul 12:00) agar mudah dibandingkan.
 */
import {CalendarService, HisabAwalBulanService, JulianDay} from "@persislabs/persis-times";

import type {HijriCriteria} from "@/lib/hijri-criteria";

export * from "@/lib/hijri-criteria";

const calendar = new CalendarService();
const julianDay = new JulianDay();

const ABQ: Record<HijriCriteria, (blnH: number, thnH: number) => number> = {
  MABIMS: (b, t) => calendar.abqMabims(b, t),
  WH: (b, t) => calendar.abqWujudulHilal(b, t),
  TURKI: (b, t) => calendar.abqTurki(b, t),
  UQ: (b, t) => calendar.abqUmmulQura(b, t),
};

const startCache = new Map<string, number>();

function normalize(year: number, month: number): [number, number] {
  const k = year * 12 + (month - 1);
  return [Math.floor(k / 12), (k % 12) + 1];
}

/** JDN tanggal 1 bulan Hijriah `month`/`year` menurut kriteria. */
export function monthStart(criteria: HijriCriteria, year: number, month: number): number {
  const [y, m] = normalize(year, month);
  const key = `${criteria}/${y}/${m}`;
  let v = startCache.get(key);
  if (v === undefined) {
    // abq* = JD awal bulan yang sudah dibulatkan ke atas → bilangan bulat = JDN hari pertama.
    v = Math.floor(ABQ[criteria](m, y) + 0.5);
    startCache.set(key, v);
  }
  return v;
}

export type HijriMonthInfo = {year: number; month: number; start: number; count: number};

export function monthInfo(criteria: HijriCriteria, year: number, month: number): HijriMonthInfo {
  const [y, m] = normalize(year, month);
  const start = monthStart(criteria, y, m);
  return {year: y, month: m, start, count: monthStart(criteria, y, m + 1) - start};
}

export type HijriDate = {year: number; month: number; day: number};

/** JDN → tanggal Hijriah. */
export function hijriFromJdn(criteria: HijriCriteria, jdn: number): HijriDate {
  // Taksiran aritmetika, lalu dikoreksi dengan awal bulan sebenarnya.
  const k = Math.floor((jdn - 1948439.5) / 29.530588861);
  let [y, m] = normalize(1, k + 1);
  while (monthStart(criteria, y, m) > jdn) {
    [y, m] = normalize(y, m - 1);
  }
  while (monthStart(criteria, y, m + 1) <= jdn) {
    [y, m] = normalize(y, m + 1);
  }
  return {year: y, month: m, day: jdn - monthStart(criteria, y, m) + 1};
}

/** JDN tanggal Masehi. */
export function jdnFromGregorian(year: number, month: number, day: number): number {
  return Math.floor(julianDay.kmjd(day, month, year) + 0.5);
}

/** JDN hari ini menurut zona waktu (menit) lokasi. */
export function todayJdn(offsetMinutes: number, nowMs = Date.now()): number {
  return Math.floor(nowMs / 86400000 + 2440587.5 + offsetMinutes / 1440 + 0.5);
}

/** JDN → epoch ms pukul 00:00 UTC tanggal tersebut (untuk diformat sebagai tanggal). */
export function jdnToUtcMs(jdn: number): number {
  return (jdn - 2440587.5 - 0.5) * 86400000;
}

export type HilalNote = {
  conjunction: number;
  sunset: number;
  /** Tinggi hilal toposentris (observed, pusat piringan) — dipakai MABIMS (°). */
  altitude: number;
  /** Elongasi geosentris (°). */
  elongation: number;
  /** Umur bulan saat ghurub (jam). */
  age: number;
};

/** Data hilal saat ghurub hari ijtimak di lokasi pengamat (HisabAwalBulanService). */
export function hilalNote(
  year: number,
  month: number,
  loc: {lat: number; lon: number; height: number; offset: number},
): HilalNote {
  const [y, m] = normalize(year, month);
  const r = new HisabAwalBulanService().hitung({
    blnH: m,
    thnH: y,
    gLon: loc.lon,
    gLat: loc.lat,
    tmZn: (loc.offset || 420) / 60,
    elev: loc.height || 0,
    pres: 1010,
    temp: 10,
    tbhHari: 0,
    optKriteria: 1,
  });
  return {
    conjunction: r.geojdIjtimak,
    sunset: r.sunsetJD,
    altitude: r.moonTopo.altitudeObservedCenter,
    elongation: r.hilal.elongationGeo,
    age: (r.sunsetJD - r.geojdIjtimak) * 24,
  };
}
