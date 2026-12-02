import {jdToDate} from "@/lib/astro/time";
import moment from "@/lib/moment";

export type TimeScale = "UT" | "TD";

/** JD → "Rabu, 12 Agustus 2026" dan "15:34:11.8" (UT/TD), seperti PERSIS Times. */
export function formatJd(jd: number | null | undefined, offsetMinutes = 0) {
  if (jd === null || jd === undefined || !Number.isFinite(jd)) {
    return {date: "-", time: "-"};
  }
  // Dibulatkan ke 0,1 detik terdekat.
  const ms = Math.round(jdToDate(jd).getTime() / 100) * 100;
  const m = moment(ms).utcOffset(offsetMinutes);
  return {date: m.format("dddd, D MMMM YYYY"), time: m.format("HH:mm:ss.S")};
}

/** Jam desimal → "02h 45m 14.4s" / "02m 18.1s". */
export function formatDuration(hours: number | null | undefined): string {
  if (hours === null || hours === undefined || !Number.isFinite(hours) || hours <= 0) {
    return "-";
  }
  const total = Math.round(hours * 36000) / 10;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total - h * 3600) / 60);
  const s = (total - h * 3600 - m * 60).toFixed(1).padStart(4, "0");
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}h ${pad(m)}m ${s}s` : `${pad(m)}m ${s}s`;
}

/** Jam desimal → "09h 29m 47.3s". */
export function formatHms(hours: number | null | undefined): string {
  if (hours === null || hours === undefined || !Number.isFinite(hours)) {
    return "-";
  }
  const total = Math.round(hours * 36000) / 10;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total - h * 3600) / 60);
  const s = (total - h * 3600 - m * 60).toFixed(1).padStart(4, "0");
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}h ${pad(m)}m ${s}s`;
}

/** Derajat desimal → "14° 48’ 04.5”". */
export function formatDms(deg: number | null | undefined): string {
  if (deg === null || deg === undefined || !Number.isFinite(deg)) {
    return "-";
  }
  const sign = deg < 0 ? "-" : "";
  const total = Math.round(Math.abs(deg) * 36000) / 10;
  const d = Math.floor(total / 3600);
  const m = Math.floor((total - d * 3600) / 60);
  const s = (total - d * 3600 - m * 60).toFixed(1).padStart(4, "0");
  return `${sign}${String(d).padStart(2, "0")}° ${String(m).padStart(2, "0")}’ ${s}”`;
}

/** Parameter rute: "1448-2" (bulan/tahun Hijriah) atau tanggal lama "2026-08-12". */
export const HIJRI_ID = /^(\d{1,4})-(\d{1,2})$/;
