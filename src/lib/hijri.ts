/**
 * Kalender Hijriah sama dengan Almanak di https://times.persis.or.id (kriteria MABIMS, Wujudul Hilal,
 * Turki/KHGT, Ummul Qura), memakai `CalendarService` dari `@persislabs/persis-times`.
 *
 * Agar tidak memuat tabel Bulan ELPMPP02 (±1,2 MB) di setiap halaman, awal bulan 1280–1799 H diambil
 * dari tabel hasil CalendarService (src/lib/hijri-table.ts, dibuat scripts/gen-hijri-table.ts). Di luar
 * rentang itu dipakai CalendarService bila sudah diaktifkan (`enablePreciseHijri` di hijri-precise.ts),
 * selain itu kalender Hijriah aritmetika (taksiran).
 *
 * Semua tanggal sipil dinyatakan sebagai JDN (Julian Day Number, hari yang berawal tengah malam
 * dan bernilai bulat pada pukul 12:00) agar mudah dibandingkan.
 */
import {JulianDay} from "@persislabs/persis-times";

import type {HijriCriteria} from "@/lib/hijri-criteria";
import {HIJRI_TABLE, HIJRI_TABLE_FIRST_YEAR, HIJRI_TABLE_YEARS} from "@/lib/hijri-table";

export * from "@/lib/hijri-criteria";

const julianDay = new JulianDay();

/** Awal bulan (JD) menurut kriteria, dari CalendarService.abq*. */
export type PreciseAbq = Record<HijriCriteria, (blnH: number, thnH: number) => number>;

let precise: PreciseAbq | null = null;

/** Dipanggil hijri-precise.ts: awal bulan di luar tabel dihitung dengan CalendarService. */
export function setPreciseHijri(abq: PreciseAbq) {
  if (!precise) {
    precise = abq;
    startCache.clear();
  }
}

/** JDN awal bulan ke-0..N dari tabel (dibuka sekali per kriteria). */
const tableStarts = new Map<HijriCriteria, Int32Array>();

function starts(criteria: HijriCriteria): Int32Array {
  let arr = tableStarts.get(criteria);
  if (!arr) {
    const {start, bits} = HIJRI_TABLE[criteria];
    const raw = atob(bits);
    const n = HIJRI_TABLE_YEARS * 12;
    arr = new Int32Array(n + 1);
    arr[0] = start;
    for (let i = 0; i < n; i++) {
      arr[i + 1] = arr[i]! + ((raw.charCodeAt(i >> 3) >> (i & 7)) & 1 ? 30 : 29);
    }
    tableStarts.set(criteria, arr);
  }
  return arr;
}

/** Kalender Hijriah aritmetika (tabular): taksiran bila tabel & CalendarService tidak tersedia. */
function tabularStart(year: number, month: number): number {
  return Math.ceil(29.5 * (month - 1)) + (year - 1) * 354 + Math.floor((3 + 11 * year) / 30) + 1948440;
}

const startCache = new Map<string, number>();

/** Tahun & bulan Hijriah dinormalkan (bulan 13 → Muharram tahun berikutnya, dst.). */
export function normalizeHijri(year: number, month: number): [number, number] {
  const k = year * 12 + (month - 1);
  return [Math.floor(k / 12), (k % 12) + 1];
}

/** JDN tanggal 1 bulan Hijriah `month`/`year` menurut kriteria. */
export function monthStart(criteria: HijriCriteria, year: number, month: number): number {
  const [y, m] = normalizeHijri(year, month);
  const key = `${criteria}/${y}/${m}`;
  let v = startCache.get(key);
  if (v === undefined) {
    const i = (y - HIJRI_TABLE_FIRST_YEAR) * 12 + (m - 1);
    if (i >= 0 && i <= HIJRI_TABLE_YEARS * 12) {
      v = starts(criteria)[i]!;
    } else if (precise) {
      // abq* = JD awal bulan yang sudah dibulatkan ke atas → bilangan bulat = JDN hari pertama.
      v = Math.floor(precise[criteria](m, y) + 0.5);
    } else {
      v = tabularStart(y, m);
    }
    startCache.set(key, v);
  }
  return v;
}

export type HijriMonthInfo = {year: number; month: number; start: number; count: number};

export function monthInfo(criteria: HijriCriteria, year: number, month: number): HijriMonthInfo {
  const [y, m] = normalizeHijri(year, month);
  const start = monthStart(criteria, y, m);
  return {year: y, month: m, start, count: monthStart(criteria, y, m + 1) - start};
}

export type HijriDate = {year: number; month: number; day: number};

/** JDN → tanggal Hijriah. */
export function hijriFromJdn(criteria: HijriCriteria, jdn: number): HijriDate {
  // Taksiran aritmetika, lalu dikoreksi dengan awal bulan sebenarnya.
  const k = Math.floor((jdn - 1948439.5) / 29.530588861);
  let [y, m] = normalizeHijri(1, k + 1);
  while (monthStart(criteria, y, m) > jdn) {
    [y, m] = normalizeHijri(y, m - 1);
  }
  while (monthStart(criteria, y, m + 1) <= jdn) {
    [y, m] = normalizeHijri(y, m + 1);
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
