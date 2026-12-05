/**
 * Hisab awal bulan & visibilitas hilal memakai `@persislabs/persis-times`, sama dengan
 * Almanak > Hisab / Peta dan Phase Bulan di https://times2.persis.or.id.
 */
import {
  DynamicalTime,
  HisabAwalBulanService,
  MoonFunction,
  PetaVisibilitasService,
} from "@persislabs/persis-times";
import "@/lib/delta-t";
import type {HisabAwalBulanResult, PetaVisibilitasHilalResult} from "@persislabs/persis-times";
import {hijriDayMs, tzHours} from "@/lib/tz";

export type {HisabAwalBulanResult, PetaVisibilitasHilalResult};

const moon = new MoonFunction();
const dynTime = new DynamicalTime();

/** Tekanan (mbar) & suhu (°C) baku PERSIS Times. */
export const PRES = 1010;
export const TEMP = 10;
/** Ketinggian tempat (m) yang dipakai PERSIS Times untuk tabel hisab per kota. */
export const CITY_ELEVATION = 10;

export const PHASE_NAMES = ["Bulan Baru (Ijtimak)", "Kuartir Pertama", "Bulan Purnama", "Kuartir Akhir"];

/**
 * JD (UT) empat fase utama Bulan untuk lunasi bulan Hijriah `month`/`year`
 * (MoonFunction.moonPhasesModified, seperti halaman Phase Bulan PERSIS Times).
 */
export function lunationPhases(year: number, month: number): number[] {
  const k = year * 12 + month;
  return [1, 2, 3, 4].map((kind) => {
    const jde = moon.moonPhasesModified(k, 0, kind);
    return jde - dynTime.deltaT(jde) / 86400;
  });
}

export type Observer = {lat: number; lon: number; height: number; offset: number; timezone?: string};

/** Hisab awal bulan di satu lokasi (Almanak > Hisab sesuai Lokasi). `tbhHari` = tambah hari. */
export function hisab(year: number, month: number, o: Observer, tbhHari = 0, elev = o.height || 0): HisabAwalBulanResult {
  return new HisabAwalBulanService().hitung({
    blnH: month,
    thnH: year,
    gLon: o.lon,
    gLat: o.lat,
    tmZn: tzHours(o, hijriDayMs(year, month, 0)),
    elev,
    pres: PRES,
    temp: TEMP,
    tbhHari,
    optKriteria: 1,
    koreksiTrue: true, // longitudeTrue Bulan geometris (tanpa nutasi), bukan apparent
  });
}

/* ------------------------------------------------------------------ */
/* Peta visibilitas                                                    */
/* ------------------------------------------------------------------ */

export type MapCriteria = "MABIMS" | "TURKI" | "WH" | "ODEH" | "YALLOP" | "SAAO" | "MAUNDER" | "BRUIN";

type Zone = {color: [number, number, number]; label: string};

/** Warna & label zona per kriteria; zona terakhir = tidak memenuhi (tanpa warna). */
export const MAP_CRITERIA: {id: MapCriteria; label: string; zones: Zone[]}[] = [
  {id: "MABIMS", label: "IR MABIMS · kriteria PERSIS (tinggi mar'i ≥ 3° & elongasi ≥ 6,4°)", zones: [{color: [0, 200, 83], label: "Memenuhi IR MABIMS"}]},
  {id: "TURKI", label: "Turki/KHGT (tinggi geosentris ≥ 5° & elongasi ≥ 8°)", zones: [{color: [0, 176, 255], label: "Memenuhi Turki/KHGT"}]},
  {id: "WH", label: "Wujudul Hilal (piringan atas bulan di atas ufuk saat ghurub)", zones: [{color: [255, 193, 7], label: "Hilal wujud"}]},
  {
    id: "ODEH",
    label: "Odeh",
    zones: [
      {color: [0, 200, 83], label: "A: mata telanjang"},
      {color: [174, 234, 0], label: "B: alat optik, mungkin mata telanjang"},
      {color: [255, 171, 0], label: "C: alat optik saja"},
    ],
  },
  {
    id: "YALLOP",
    label: "Yallop",
    zones: [
      {color: [0, 200, 83], label: "A: mudah dilihat"},
      {color: [174, 234, 0], label: "B: cuaca cerah"},
      {color: [255, 214, 0], label: "C: perlu alat optik"},
      {color: [255, 145, 0], label: "D: perlu alat optik"},
      {color: [255, 82, 82], label: "E: tidak terlihat"},
    ],
  },
  {
    id: "SAAO",
    label: "SAAO",
    zones: [
      {color: [0, 200, 83], label: "Terlihat dengan mata telanjang"},
      {color: [255, 171, 0], label: "Mungkin terlihat dengan alat optik"},
    ],
  },
  {id: "MAUNDER", label: "Maunder", zones: [{color: [0, 200, 83], label: "Memenuhi Maunder"}]},
  {id: "BRUIN", label: "Bruin", zones: [{color: [0, 200, 83], label: "Memenuhi Bruin"}]},
];

/** Indeks zona (0 = terbaik) atau -1 bila tidak memenuhi / bulan di bawah ufuk. */
export function mapZone(criteria: MapCriteria, r: PetaVisibilitasHilalResult): number {
  // Belum ijtimak saat ghurub, atau bulan di bawah ufuk → tidak diwarnai (legenda PERSIS Times).
  if (r.geojdIjtimak > r.sunsetJD || r.moonGeoAltitude <= 0) {
    return -1;
  }
  switch (criteria) {
    case "MABIMS":
      return r.mabimsVisible ? 0 : -1;
    case "TURKI":
      return r.turkiVisible ? 0 : -1;
    case "WH": {
      // Piringan atas (observed) di atas ufuk, seperti CalendarService.abqWujudulHilal.
      const sd = r.moonAltitude - r.moonLowerLimbAltitude;
      return r.moonTopoAltitudeObsCenter + sd > 0 ? 0 : -1;
    }
    case "ODEH":
      return "ABC".indexOf(r.zonaOdeh[0]!);
    case "YALLOP":
      return "ABCDE".indexOf(r.zonaYallop[0]!);
    case "SAAO":
      return r.saaoStatus.startsWith("Terlihat") ? 0 : r.saaoStatus.startsWith("Mungkin") ? 1 : -1;
    case "MAUNDER":
      return r.maunderVisible ? 0 : -1;
    case "BRUIN":
      return r.bruinVisible ? 0 : -1;
  }
}

export type MapGrid = {
  step: number;
  lats: number[];
  lons: number[];
  /** results[i][j] untuk lats[i], lons[j]; null bila tidak ada ghurub (lintang tinggi). */
  results: (PetaVisibilitasHilalResult | null)[][];
};

/**
 * Hitung grid peta visibilitas secara bertahap (agar UI tetap responsif).
 * `onProgress` menerima 0..1; kembalikan `false` dari `isCancelled` untuk lanjut.
 */
export async function computeMapGrid(
  year: number,
  month: number,
  tbhHari: number,
  step: number,
  onProgress: (p: number) => void,
  isCancelled: () => boolean,
): Promise<MapGrid | null> {
  const svc = new PetaVisibilitasService();
  const pre = svc.preHitung({blnH: month, thnH: year});
  // Semua titik memakai sore pada tanggal (UT) ijtimak + tbhHari: ghurub dicari mulai pukul 12:00 UT
  // tanggal itu, sehingga tanggal lokalnya sama di seluruh dunia (tidak terpotong oleh zona waktu).
  const shift = Math.floor(pre.jdIjtimak + 0.5) - pre.jdIjtimak + tbhHari;
  const lats: number[] = [];
  for (let lat = 60; lat >= -60 + 1e-9; lat -= step) {
    lats.push(lat);
  }
  const lons: number[] = [];
  for (let lon = -180 + step / 2; lon < 180; lon += step) {
    lons.push(lon);
  }
  const results: (PetaVisibilitasHilalResult | null)[][] = [];
  for (let i = 0; i < lats.length; i++) {
    const row: (PetaVisibilitasHilalResult | null)[] = [];
    for (const lon of lons) {
      try {
        const r = svc.hitung({
          blnH: month,
          thnH: year,
          gLon: lon,
          gLat: lats[i]!,
          tmZn: Math.round(lon / 15),
          tbhHari: shift,
          jdIjtimak: pre.jdIjtimak,
          deltaT: pre.deltaT,
        });
        row.push(Number.isFinite(r.sunsetJD) && Number.isFinite(r.moonGeoAltitude) ? r : null);
      } catch {
        row.push(null);
      }
    }
    results.push(row);
    onProgress((i + 1) / lats.length);
    await new Promise((resolve) => setTimeout(resolve, 0));
    if (isCancelled()) {
      return null;
    }
  }
  return {step, lats, lons, results};
}
