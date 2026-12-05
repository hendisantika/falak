/**
 * Arah kiblat, bayangan kiblat harian, rashdul kiblat (Matahari & Bulan) dan antipoda Ka'bah
 * dari `QiblaService` @persislabs/persis-times — sama dengan menu Arah Kiblat PERSIS Times.
 */
import {ArahKiblat, DynamicalTime, JulianDay, MoonFunction, QiblaService, SunFunction} from "@persislabs/persis-times";
import "@/lib/delta-t";
import type {QiblaEventResult} from "@persislabs/persis-times";

export type {QiblaEventResult};

export type QiblaMethod = "spherical" | "ellipsoid" | "vincenty";

export const QIBLA_METHODS: {id: QiblaMethod; label: string; description: string}[] = [
  {id: "spherical", label: "Spherical", description: "Trigonometri bola (bumi bulat sempurna, jarak dengan jari-jari rata-rata 6.371 km)"},
  {id: "ellipsoid", label: "Ellipsoid", description: "Koreksi lintang geodetik ke geosentrik (WGS84)"},
  {id: "vincenty", label: "Vincenty", description: "Geodesik pada ellipsoid WGS84 (paling teliti)"},
];

/** Koordinat Ka'bah yang dipakai PERSIS Times. */
export const KAABA = {lat: 21.422505555555556, lon: 39.82618611111111};

const service = new QiblaService();
const arah = new ArahKiblat();
const julian = new JulianDay();
const dynTime = new DynamicalTime();
const sun = new SunFunction();
const moon = new MoonFunction();

/** Jari-jari ekuator WGS84 yang dipakai QiblaService untuk jarak spherical (km). */
const LIBRARY_SPHERE_RADIUS_KM = 6378.137;
/**
 * Jari-jari rata-rata Bumi (km). Bola dengan jari-jari ekuator memberi jarak ±0,1% terlalu panjang
 * (Jakarta: 7.925,7 vs Vincenty 7.919,0 km); jari-jari rata-rata lebih dekat ke geodesik (7.916,8 km).
 */
export const MEAN_EARTH_RADIUS_KM = 6371;

type LatLon = {lat: number; lon: number};
type Ymd = {y: number; m: number; d: number};

export type QiblaDirection = {method: QiblaMethod; azimuth: number; distanceKm: number};

/**
 * Arah (azimut dari utara sejati, searah jarum jam) & jarak ke Ka'bah untuk ketiga metode.
 * Memakai `ArahKiblat` (sama dengan isi `QiblaService.getQibla`) tanpa ikut menghitung rashdul & antipoda
 * setahun yang tidak dipakai di sini (±140 ms per panggilan).
 */
export function qiblaDirections(loc: LatLon): QiblaDirection[] {
  const {lon, lat} = loc;
  return [
    {
      method: "spherical",
      azimuth: arah.arahQiblatSpherical(lon, lat),
      distanceKm: (arah.jarakQiblatSpherical(lon, lat) / LIBRARY_SPHERE_RADIUS_KM) * MEAN_EARTH_RADIUS_KM,
    },
    {method: "ellipsoid", azimuth: arah.arahQiblaWithEllipsoidCorrection(lon, lat), distanceKm: arah.jarakQiblatEllipsoid(lon, lat)},
    {method: "vincenty", azimuth: arah.arahQiblaVincenty(lon, lat, "PtoQ"), distanceKm: arah.arahQiblaVincenty(lon, lat, "Dist") / 1e3},
  ];
}

export type ShadowTime = {hours: number; sunUp: boolean; altitude: number};
export type ShadowRow = {day: number; shadows: [ShadowTime | null, ShadowTime | null]};

function shadowTime(hours: number | null, date: Ymd, loc: LatLon, tzHours: number): ShadowTime | null {
  if (hours === null || !Number.isFinite(hours)) {
    return null;
  }
  const jd = julian.kmjd(date.d, date.m, date.y, hours, tzHours);
  const altitude = sun.sunGeocentricAltitude(jd, dynTime.deltaT(jd), loc.lon, loc.lat);
  return {hours, sunUp: altitude > 0, altitude};
}

/**
 * Waktu bayangan benda tegak searah kiblat (jam desimal waktu lokal) untuk satu bulan.
 * Ada dua solusi sudut waktu; yang terjadi saat Matahari di bawah ufuk ditandai `sunUp: false`.
 */
export function shadowMonth(y: number, m: number, loc: LatLon, tzHours: number, method: QiblaMethod): ShadowRow[] {
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const rows = service.getQiblaRange({
    tglAwal: 1,
    blnAwal: m,
    thnAwal: y,
    tglAkhir: last,
    blnAkhir: m,
    thnAkhir: y,
    gLon: loc.lon,
    gLat: loc.lat,
    tmZn: tzHours,
    azQiblat: method,
  });
  return rows.map((r, i) => {
    const date = {y, m, d: i + 1};
    return {
      day: i + 1,
      shadows: [shadowTime(r.bayangan1, date, loc, tzHours), shadowTime(r.bayangan2, date, loc, tzHours)],
    };
  });
}

export type YearEvents = {year: number; rashdul: [QiblaEventResult, QiblaEventResult]; antipoda: [QiblaEventResult, QiblaEventResult]};

/** Rashdul kiblat Matahari (Matahari di atas Ka'bah) & antipoda (Matahari di atas titik antipoda Ka'bah). */
export function yearEvents(from: number, to: number, tzHours: number): YearEvents[] {
  const rashdul = service.getRashdulRange({tahunAwal: from, tahunAkhir: to, tmZn: tzHours});
  const antipoda = service.getAntipodaRange({tahunAwal: from, tahunAkhir: to, tmZn: tzHours});
  return rashdul.map((r, i) => ({
    year: r.tahun,
    rashdul: [r.rashdul1, r.rashdul2],
    antipoda: [antipoda[i]!.antipoda1, antipoda[i]!.antipoda2],
  }));
}

/** Batas selisih deklinasi Bulan − lintang Ka'bah (sama dengan `rashdulQiblatBulan` persis-times). */
const MOON_DEC_LIMIT = 0.5;
/** Laju rata-rata sudut waktu Bulan (derajat/hari). */
const MOON_LHA_RATE = 347.81;

function wrap180(v: number) {
  return ((((v + 180) % 360) + 360) % 360) - 180;
}

function moonLhaKaaba(jd: number) {
  return wrap180(moon.moonGeocentricGreenwichHourAngle(jd, dynTime.deltaT(jd)) + KAABA.lon);
}

/**
 * Rashdul kiblat Bulan: Bulan berkulminasi atas di Makkah dengan deklinasi ≤ 0,5° dari lintang Ka'bah.
 *
 * Tidak memakai `getRashdulBulanRange` persis-times 0.1.1: waktu hasilnya bergeser ±12 jam (sudut waktu Bulan
 * di Makkah ±173°, yaitu kulminasi bawah). Di sini kulminasi atas dicari langsung dari sudut waktu Bulan
 * (`MoonFunction`, persis-times) dengan iterasi Newton.
 */
export function moonRashdul(year: number, tzHours: number): QiblaEventResult[] {
  const start = julian.kmjd(1, 1, year, 0, 0);
  const end = julian.kmjd(1, 1, year + 1, 0, 0);
  const events: QiblaEventResult[] = [];
  // Langkah < 1 hari Bulan (24j 50m) agar tidak ada kulminasi yang terlewat; duplikat dibuang.
  for (let jd0 = start; jd0 < end; jd0 += 1) {
    let jd = jd0 - moonLhaKaaba(jd0) / MOON_LHA_RATE;
    for (let i = 0; i < 4; i++) {
      jd -= moonLhaKaaba(jd) / MOON_LHA_RATE;
    }
    if (jd < start || jd >= end || events.some((e) => Math.abs(e.jd - jd) < 0.5)) {
      continue;
    }
    const dec = moon.moonGeocentricDeclination(jd, dynTime.deltaT(jd));
    const diff = Math.abs(dec - KAABA.lat);
    if (diff <= MOON_DEC_LIMIT) {
      const local = jd + 0.5 + tzHours / 24;
      events.push({jd, jamDes: (local - Math.floor(local)) * 24, tinggi: 90 - diff, deklinasi: dec});
    }
  }
  return events.sort((a, b) => a.jd - b.jd);
}
