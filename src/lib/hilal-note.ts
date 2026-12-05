/**
 * Data hilal saat ghurub (HisabAwalBulanService). Terpisah dari hijri.ts karena memuat tabel Bulan
 * ELPMPP02 (±1,2 MB): dimuat dinamis oleh kalender setelah tanggal tampil.
 */
import {HisabAwalBulanService} from "@persislabs/persis-times";
import "@/lib/delta-t";

import {normalizeHijri} from "@/lib/hijri";
import {enablePreciseHijri} from "@/lib/hijri-precise";
import {hijriDayMs, tzHours} from "@/lib/tz";

enablePreciseHijri();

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
  loc: {lat: number; lon: number; height: number; offset: number; timezone?: string},
): HilalNote {
  const [y, m] = normalizeHijri(year, month);
  const r = new HisabAwalBulanService().hitung({
    blnH: m,
    thnH: y,
    gLon: loc.lon,
    gLat: loc.lat,
    tmZn: tzHours(loc, hijriDayMs(y, m, 0)),
    elev: loc.height || 0,
    pres: 1010,
    temp: 10,
    tbhHari: 0,
    optKriteria: 1,
    koreksiTrue: true, // longitudeTrue Bulan geometris (tanpa nutasi), bukan apparent
  });
  return {
    conjunction: r.geojdIjtimak,
    sunset: r.sunsetJD,
    altitude: r.moonTopo.altitudeObservedCenter,
    elongation: r.hilal.elongationGeo,
    age: (r.sunsetJD - r.geojdIjtimak) * 24,
  };
}
