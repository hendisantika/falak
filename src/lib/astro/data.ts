import allLocations from "./all-locations";
import indonesiaLocations from "./location";
import calcPrayer from "./prayer";
import timezones from "./timezone";

export type LocationData = {
  id: number;
  name: string;
  lat: number;
  lon: number;
  /** Offset zona waktu, mis. "+07" atau "+0330". */
  zone: string;
  zone_name: string;
  propinsi?: string;
  ibukota?: boolean;
};

export type TimezoneData = {id: string; offset: number};

/** Kota-kota di Indonesia (dipakai juga untuk tabel hilal wilayah Indonesia). */
export const INDONESIA_LOCATIONS = indonesiaLocations as unknown as LocationData[];

/** Indonesia + kota-kota dunia. */
export const ALL_LOCATIONS = allLocations as unknown as LocationData[];

export const TIMEZONES = timezones as unknown as TimezoneData[];

/* ------------------------------------------------------------------ */
/* Waktu shalat                                                        */
/* ------------------------------------------------------------------ */


export type PrayerName =
  | "subuh"
  | "terbit"
  | "dhuha"
  | "dzuhur"
  | "ashar"
  | "maghrib"
  | "isya"
  | "tengah"
  | "pertiga";

export type PrayerTime = {name: PrayerName; jd: number; /** epoch ms (UTC) */ time: number};

export function prayerTimes(
  y: number,
  m: number,
  d: number,
  loc: {lat: number; lon: number; height?: number},
  config: object,
): PrayerTime[] {
  return calcPrayer(y, m, d, loc, config) as unknown as PrayerTime[];
}
