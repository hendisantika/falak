/**
 * Jarak Safar seperti menu Lainnya → Jarak Safar di PERSIS Times: jarak geodesik Vincenty (WGS84)
 * dari `@persislabs/persis-times` antara Rumahku dan Lokasi 2, dibandingkan dengan jarak minimal safar.
 */
import {parseKoordinat, vincentyDistance} from "@persislabs/persis-times";
import "@/lib/delta-t";
import type {VincentyResult} from "@persislabs/persis-times";

export type {VincentyResult};

export type SafarPoint = {name: string; lat: number; lon: number};

/** Minimal safar bawaan PERSIS Times (km). */
export const DEFAULT_MIN_SAFAR_KM = 5;

/** Preset jarak minimal safar beserta rujukannya (perbedaan mazhab yang sah). */
export const SAFAR_PRESETS: {km: number; label: string; source: string}[] = [
  {km: 5, label: "PERSIS · 5 km", source: "Bawaan PERSIS Times."},
  {
    km: 81,
    label: "Jumhur · 4 burud ≈ 81 km",
    source: "Jumhur fuqaha (Malikiyah, Syafi'iyah, Hanabilah): 4 burud = 16 farsakh = 48 mil Hasyimi, ±81–89 km tergantung konversi mil.",
  },
];

/**
 * Baca koordinat dari teks: desimal (`-6.971087, 107.517437`) atau DMS (`6° 58′ 15.87″ LS | 107° 31′ 2.77″ BT`).
 * Tanda kutip lengkung (’ ”) — format tampilan PERSIS Times — dinormalkan dulu karena `parseKoordinat`
 * hanya mengenali ′/″/'/".
 */
export function parseCoordinate(text: string): {lat: number; lon: number} | null {
  const normalized = text
    .replace(/[’‘`´]/g, "′")
    .replace(/[”“]/g, "″")
    // "-6° … LS": belahan sudah ditentukan huruf, tanda minus diabaikan.
    .replace(/-\s*(\d+(?:[.,]\d+)?\s*°)/g, "$1");
  const r = parseKoordinat(normalized);
  if (!r) {
    return null;
  }
  const [lat, lon] = r;
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? {lat, lon} : null;
}

/** Jarak & azimut titik 1 → titik 2; null bila Vincenty tidak konvergen (titik hampir antipodal). */
export function safarDistance(a: SafarPoint, b: SafarPoint): VincentyResult | null {
  const r = vincentyDistance(a.lat, a.lon, b.lat, b.lon);
  return Number.isFinite(r.jarakMeter) ? r : null;
}

function dms(value: number, pos: string, neg: string) {
  const abs = Math.abs(value);
  let d = Math.floor(abs);
  let m = Math.floor((abs - d) * 60);
  let s = Math.round(((abs - d) * 60 - m) * 60 * 100) / 100;
  if (s >= 60) {
    s = 0;
    m += 1;
  }
  if (m >= 60) {
    m = 0;
    d += 1;
  }
  return `${d}° ${m}′ ${s.toFixed(2)}″ ${value < 0 ? neg : pos}`;
}

/** Format koordinat seperti PERSIS Times: `6° 10′ 12.60″ LS | 106° 49′ 51.60″ BT`. */
export function formatCoordinate(lat: number, lon: number): string {
  return `${dms(lat, "LU", "LS")} | ${dms(lon, "BT", "BB")}`;
}

export function formatKm(km: number): string {
  return km < 10 ? km.toFixed(3) : km < 100 ? km.toFixed(2) : km.toFixed(1);
}
