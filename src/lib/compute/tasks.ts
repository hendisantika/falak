/**
 * Hitungan berat yang dijalankan di Web Worker (`compute.worker.ts`) agar main thread tetap responsif.
 * Tambahkan fungsi murni di sini; argumen & hasilnya harus bisa di-structured-clone (objek/angka/string).
 */
import {globalEclipses, localEclipse} from "@/lib/eclipse";
import type {Observer as LocalObserver} from "@/lib/eclipse";
import {ephemeris} from "@/lib/ephemeris";
import type {Observer} from "@/lib/ephemeris";
import {globalLunars, localLunar} from "@/lib/lunar-eclipse";
import {moonRashdul, yearEvents} from "@/lib/qibla";

const DAY_MS = 86_400_000;

/** Lintasan Matahari & Bulan (azimut/tinggi apparent) tiap 10 menit selama 24 jam sejak `dayStartMs` (UT). */
function skyPaths(dayStartMs: number, o: Observer) {
  const sunPath: {az: number; alt: number}[] = [];
  const moonPath: {az: number; alt: number}[] = [];
  for (let m = 0; m <= 1440; m += 10) {
    const jd = (dayStartMs + m * 60_000) / DAY_MS + 2440587.5;
    const s = ephemeris("sun", jd, o, "UT", "a");
    const mo = ephemeris("moon", jd, o, "UT", "a");
    sunPath.push({az: s.az, alt: s.alt});
    moonPath.push({az: mo.az, alt: mo.alt});
  }
  return {sunPath, moonPath};
}

/** Gerhana Bulan global per bulan Hijriah + hasil lokal untuk pengamat. */
function lunarList(fromYear: number, toYear: number, o: LocalObserver) {
  return globalLunars(fromYear, toYear).map(({year, month, result}) => ({year, month, result, local: localLunar(year, month, o)}));
}

/** Gerhana Matahari global per bulan Hijriah + hasil lokal untuk pengamat. */
function solarList(fromYear: number, toYear: number, o: LocalObserver) {
  return globalEclipses(fromYear, toYear).map(({year, month, result}) => ({year, month, result, local: localEclipse(year, month, o)}));
}

export const TASKS = {yearEvents, moonRashdul, skyPaths, lunarList, solarList};

export type ComputeTasks = typeof TASKS;
export type TaskName = keyof ComputeTasks;
export type TaskArgs<K extends TaskName> = Parameters<ComputeTasks[K]>;
export type TaskResult<K extends TaskName> = ReturnType<ComputeTasks[K]>;
