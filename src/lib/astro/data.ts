import allLocations from "./all-locations";
import indonesiaLocations from "./location";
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
