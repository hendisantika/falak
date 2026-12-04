/**
 * Konversi kalender & Julian Day seperti menu Konversi Kalender dan Julian Day di PERSIS Times.
 *
 * - Hakiki: awal bulan dari `CalendarService.abq*` (lihat `hijri.ts`) menurut kriteria.
 * - Urfi: kalender aritmetik `JulianDay.khcjdn`/`cjdnkh` dengan epoch Jumat 16 Juli 622 M dan pola
 *   kabisat 2 (2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29) — default PERSIS Times.
 * - Semua tanggal sipil dinyatakan sebagai JDN (bilangan bulat, hari berawal tengah malam).
 */
import {JulianDay} from "@persislabs/persis-times";
import "@/lib/delta-t";

import {HIJRI_CRITERIA, hijriFromJdn, jdnFromGregorian, monthInfo} from "@/lib/hijri";
import type {HijriCriteria, HijriDate} from "@/lib/hijri";
import {enablePreciseHijri} from "@/lib/hijri-precise";

// Halaman ini bisa menjangkau tahun mana pun: di luar tabel 1–1799 H pakai CalendarService.
enablePreciseHijri();

const julianDay = new JulianDay();

/** Epoch & pola kabisat Urfi (default PERSIS Times). */
const URFI_EPOCH = 2;
const URFI_LEAP = 2;

export const WEEKDAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Ahad"];

export const GREGORIAN_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/** Nama hari dari JDN (JDN mod 7 = 0 → Senin). */
export function weekday(jdn: number): string {
  return WEEKDAYS[((jdn % 7) + 7) % 7];
}

export type GregorianDate = {year: number; month: number; day: number};

/** JDN → tanggal Masehi (Gregorian sejak 15 Oktober 1582, Julian sebelumnya — sama dengan `JulianDay.jdkm`). */
export function gregorianFromJdn(jdn: number): GregorianDate {
  const jd = jdn - 0.5;
  return {
    year: Number(julianDay.jdkm(jd, 0, "THNM")),
    month: Number(julianDay.jdkm(jd, 0, "BLNM")),
    day: Number(julianDay.jdkm(jd, 0, "TGLM")),
  };
}

/** JDN tanggal Masehi; null bila tanggal tidak ada (mis. 30 Februari). */
export function jdnFromGregorianChecked(d: GregorianDate): number | null {
  if (![d.year, d.month, d.day].every(Number.isInteger) || d.month < 1 || d.month > 12 || d.day < 1 || d.day > 31) {
    return null;
  }
  const jdn = jdnFromGregorian(d.year, d.month, d.day);
  const back = gregorianFromJdn(jdn);
  return back.year === d.year && back.month === d.month && back.day === d.day ? jdn : null;
}

export function formatGregorian(jdn: number): string {
  const g = gregorianFromJdn(jdn);
  const year = g.year > 0 ? `${g.year}` : `${1 - g.year} SM`;
  return `${weekday(jdn)}, ${g.day} ${GREGORIAN_MONTHS[g.month - 1]} ${year}`;
}

/** Sistem kalender Hijriah: kriteria hakiki atau Urfi (aritmetik). */
export type HijriSystem = HijriCriteria | "URFI";

export const HIJRI_SYSTEMS: {id: HijriSystem; label: string}[] = [
  ...HIJRI_CRITERIA.map((c) => ({id: c.id as HijriSystem, label: `Hakiki · ${c.label}`})),
  {id: "URFI", label: "Urfi (aritmetik)"},
];

export function systemLabel(s: HijriSystem): string {
  return HIJRI_SYSTEMS.find((x) => x.id === s)?.label ?? s;
}

/** JDN → tanggal Hijriah menurut sistem. */
export function hijriOf(system: HijriSystem, jdn: number): HijriDate {
  if (system === "URFI") {
    return {
      year: julianDay.cjdnkh(jdn, {hCalE: URFI_EPOCH, hCalL: URFI_LEAP, optResult: "THNH"}) as number,
      month: julianDay.cjdnkh(jdn, {hCalE: URFI_EPOCH, hCalL: URFI_LEAP, optResult: "BLNH"}) as number,
      day: julianDay.cjdnkh(jdn, {hCalE: URFI_EPOCH, hCalL: URFI_LEAP, optResult: "TGLH"}) as number,
    };
  }
  return hijriFromJdn(system, jdn);
}

/** Jumlah hari bulan Hijriah menurut sistem. */
export function hijriMonthLength(system: HijriSystem, year: number, month: number): number {
  if (system === "URFI") {
    const next = month === 12 ? julianDay.khcjdn(1, 1, year + 1, URFI_EPOCH, URFI_LEAP) : julianDay.khcjdn(1, month + 1, year, URFI_EPOCH, URFI_LEAP);
    return next - julianDay.khcjdn(1, month, year, URFI_EPOCH, URFI_LEAP);
  }
  return monthInfo(system, year, month).count;
}

/** Tanggal Hijriah → JDN; null bila tanggal melebihi panjang bulan. */
export function jdnFromHijri(system: HijriSystem, h: HijriDate): number | null {
  if (![h.year, h.month, h.day].every(Number.isInteger) || h.year < 1 || h.month < 1 || h.month > 12 || h.day < 1) {
    return null;
  }
  if (h.day > hijriMonthLength(system, h.year, h.month)) {
    return null;
  }
  if (system === "URFI") {
    return julianDay.khcjdn(h.day, h.month, h.year, URFI_EPOCH, URFI_LEAP);
  }
  return monthInfo(system, h.year, h.month).start + h.day - 1;
}

// ---------------------------------------------------------------- Julian Day

/** Masehi + jam lokal (zona `tz` jam) → JD, sama dengan Julian Day PERSIS Times (`JulianDay.kmjd`). */
export function julianDayOf(d: GregorianDate, hour: number, minute: number, second: number, tz = 0): number {
  return julianDay.kmjd(d.day, d.month, d.year, hour + minute / 60 + second / 3600, tz);
}

export type JdCalendar = GregorianDate & {weekday: string; time: string; jdn: number};

/** JD → Masehi + jam pada zona `tz` (jam), dibulatkan ke detik terdekat seperti PERSIS Times. */
export function calendarFromJd(jd: number, tz = 0): JdCalendar {
  const total = Math.round((jd + 0.5 + tz / 24) * 86400);
  const jdn = Math.floor(total / 86400);
  const secs = total - jdn * 86400;
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    ...gregorianFromJdn(jdn),
    jdn,
    weekday: weekday(jdn),
    time: `${pad(Math.floor(secs / 3600))}:${pad(Math.floor(secs / 60) % 60)}:${pad(secs % 60)}`,
  };
}
