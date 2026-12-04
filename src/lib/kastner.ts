/**
 * Kurva Kastner seperti tab Almanak → Kurva Kastner di PERSIS Times: nilai visibilitas Dm per menit
 * sejak ghurub untuk koefisien ekstingsi k = 0,2 / 0,4 / 0,6 (`hitungKastner`, @persislabs/persis-times).
 */
import {hitungKastner, KASTNER_AMBANG_DM, KastnerMode, KastnerObserver, KastnerOptics} from "@persislabs/persis-times";
import "@/lib/delta-t";
import type {KastnerResult} from "@persislabs/persis-times";

export type {KastnerResult};
export {KASTNER_AMBANG_DM, KastnerMode};

export const KASTNER_MODES: {id: KastnerMode; label: string}[] = [
  {id: KastnerMode.kasatMata, label: "Kasat Mata"},
  {id: KastnerMode.binokular, label: "Binokular"},
  {id: KastnerMode.teleskop, label: "Teleskop"},
];

/** Kondisi langit per indeks `dm[i]`. */
export const KASTNER_K = [
  {k: "0,2", label: "Bersih", color: "#eab308"},
  {k: "0,4", label: "Moderat", color: "#3b82f6"},
  {k: "0,6", label: "Kotor", color: "#ef4444"},
];

export type Optics = {n: number; t: number; dsD: number; usia: number; d: number; m: number; thetaS: number};

/** Nilai bawaan faktor koreksi (sama dengan PERSIS Times). */
export const DEFAULT_OPTICS: Optics = (() => {
  const o = new KastnerOptics();
  return {n: o.n, t: o.t, dsD: o.dsD, usia: o.usia, d: o.d, m: o.m, thetaS: o.thetaS};
})();

export type KastnerParams = {
  year: number;
  month: number;
  day: number;
  minutes: number;
  mode: KastnerMode;
  sky: Optics;
  hilal: Optics;
  obs: {name: string; lat: number; lon: number; height: number; tz: number};
};

/** Hitung kurva Kastner; `error` berisi pesan bila Matahari tidak terbenam / input tidak valid. */
export function computeKastner(p: KastnerParams): {result: KastnerResult | null; error: string} {
  try {
    const result = hitungKastner({
      blnH: p.month,
      thnH: p.year,
      tambahHari: p.day,
      jumlahMenit: p.minutes,
      mode: p.mode,
      obs: new KastnerObserver({name: p.obs.name, lat: p.obs.lat, lon: p.obs.lon, elev: p.obs.height, tz: p.obs.tz}),
      sky: new KastnerOptics(p.sky),
      hilal: new KastnerOptics(p.hilal),
    });
    if (!result.menit.length) {
      // Bulan sudah terbenam saat Matahari terbenam: library tetap mengisi maxStr, jadi diabaikan.
      return {result: null, error: `Bulan sudah terbenam sebelum Matahari terbenam (${result.sunsetStr}) pada ${result.masehi}, sehingga tidak ada kurva. Coba tambah hari.`};
    }
    return {result, error: ""};
  } catch (e) {
    return {result: null, error: `Kurva Kastner tidak dapat dihitung: ${(e as Error).message || "perhitungan gagal"}.`};
  }
}

/** "HH:MM:SS" + menit → "HH:MM:SS". */
export function addMinutes(hms: string, minutes: number): string {
  const [h = 0, m = 0, s = 0] = hms.split(":").map(Number);
  const total = (((h * 3600 + m * 60 + s + Math.round(minutes * 60)) % 86400) + 86400) % 86400;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
}
