import {fetchElevation, nearestTimezone, reversePlace} from "@/lib/geocode";
import type {LocationSetting} from "@/lib/settings";

/** Pesan galat yang bisa ditampilkan langsung ke pengguna. */
export class DeviceLocationError extends Error {}

function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new DeviceLocationError("Perangkat/browser tidak mendukung lokasi."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      resolve,
      (err) =>
        reject(
          new DeviceLocationError(
            err.code === err.PERMISSION_DENIED
              ? "Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di browser, atau pakai mode Manual."
              : "Lokasi perangkat tidak dapat diambil. Pastikan GPS/lokasi aktif lalu coba lagi.",
          ),
        ),
      {enableHighAccuracy: true, timeout: 15000, maximumAge: 5 * 60_000},
    );
  });
}

/**
 * Lokasi dari perangkat (Geolocation API): koordinat GPS, nama tempat (reverse geocoding),
 * ketinggian, dan timezone. Ketinggian memakai altitude GPS bila ada, selain itu data elevasi.
 */
export async function locateDevice(): Promise<Omit<LocationSetting, "auto">> {
  const pos = await currentPosition();
  const lat = Number(pos.coords.latitude.toFixed(6));
  const lon = Number(pos.coords.longitude.toFixed(6));
  const [name, elevation] = await Promise.all([reversePlace(lat, lon), fetchElevation(lat, lon)]);
  const tz = nearestTimezone(lat, lon);
  const gpsAltitude = pos.coords.altitude;
  const height = elevation ?? (gpsAltitude !== null ? Math.round(gpsAltitude) : 0);
  return {
    id: 0,
    name: name ?? "Lokasi perangkat",
    lat,
    lon,
    timezone: tz?.timezone ?? "Asia/Jakarta",
    offset: tz?.offset ?? 420,
    height,
  };
}

/** Jarak kasar (km) antara dua titik; cukup untuk memutuskan perlu memperbarui lokasi atau tidak. */
export function distanceKm(a: {lat: number; lon: number}, b: {lat: number; lon: number}): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  return 6371 * Math.sqrt(dLat * dLat + dLon * dLon);
}
