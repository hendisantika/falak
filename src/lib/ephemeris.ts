/**
 * Ephemeris Matahari & Bulan memakai `@persislabs/persis-times` (sama dengan "Data Ephemeris"
 * di https://times2.persis.or.id).
 *
 * PERSIS Times menghitung tabel per jam TD dengan ΔT = 0 (JD masukan langsung dipakai sebagai
 * waktu dinamis). Skala "TD" di sini meniru perilaku itu; skala "UT" memakai ΔT sebenarnya.
 */
import {
  DynamicalTime,
  MoonDistance,
  MoonFunction,
  MoonLatitude,
  MoonLongitude,
  SunFunction,
} from "@persislabs/persis-times";
import "@/lib/delta-t";

export type Body = "sun" | "moon";
export type TimeScale = "TD" | "UT";
/** g = geosentris, t = toposentris tanpa atmosfer, a = toposentris apparent (refraksi), o = observed. */
export type AltMethod = "g" | "t" | "a" | "o";

export type EphemerisRow = {
  /** JD masukan (TD atau UT sesuai skala). */
  jd: number;
  deltaT: number;
  lon: number;
  lat: number;
  ra: number;
  dec: number;
  gha: number;
  lha: number;
  alt: number;
  az: number;
  /** Jarak geosentris (KM). */
  range: number;
  /** Jarak geosentris (AU). */
  au: number;
  hp: number;
  sd: number;
  /** Matahari: equation of time (menit). */
  eot?: number;
  /** Bulan: sudut fase, fraksi iluminasi (0..1), bright limb, elongasi. */
  phase?: number;
  fraction?: number;
  limb?: number;
  elongation?: number;
};

export type Observer = {lat: number; lon: number; height: number};

const sun = new SunFunction();
const moon = new MoonFunction();
const moonLon = new MoonLongitude();
const moonLat = new MoonLatitude();
const moonDis = new MoonDistance();
const dynTime = new DynamicalTime();

const PRES = 1010;
const TEMP = 10;
const ALT_CODE = {t: "htc", a: "htac", o: "htoc"} as const;

function sunRow(jd: number, dt: number, o: Observer, altMethod: AltMethod): EphemerisRow {
  const {lon: gLon, lat: gLat, height: elev} = o;
  const geo = altMethod === "g";
  return {
    jd,
    deltaT: dt,
    lon: sun.sunGeocentricLongitude(jd, dt, "Appa"),
    lat: sun.sunGeocentricLatitude(jd, dt),
    ra: sun.sunGeocentricRightAscension(jd, dt),
    dec: sun.sunGeocentricDeclination(jd, dt),
    gha: sun.sunGeocentricGreenwichHourAngle(jd, dt),
    lha: sun.sunGeocentricLocalHourAngle(jd, dt, gLon),
    alt: geo
      ? sun.sunGeocentricAltitude(jd, dt, gLon, gLat)
      : sun.sunTopocentricAltitude(jd, dt, gLon, gLat, elev, PRES, TEMP, ALT_CODE[altMethod]),
    az: geo ? sun.sunGeocentricAzimuth(jd, dt, gLon, gLat) : sun.sunTopocentricAzimuth(jd, dt, gLon, gLat, elev),
    range: sun.sunGeocentricDistance(jd, dt, "KM"),
    au: sun.sunGeocentricDistance(jd, dt, "AU"),
    hp: sun.sunEquatorialHorizontalParallax(jd, dt),
    sd: sun.sunGeocentricSemidiameter(jd, dt),
    eot: sun.equationOfTime(jd, dt) * 60,
  };
}

function moonRow(jd: number, dt: number, o: Observer, altMethod: AltMethod): EphemerisRow {
  const {lon: gLon, lat: gLat, height: elev} = o;
  const geo = altMethod === "g";
  return {
    jd,
    deltaT: dt,
    lon: moonLon.moonGeocentricLongitude(jd, dt, "Appa"),
    lat: moonLat.moonGeocentricLatitude(jd, dt, "Appa"),
    ra: moon.moonGeocentricRightAscension(jd, dt),
    dec: moon.moonGeocentricDeclination(jd, dt),
    gha: moon.moonGeocentricGreenwichHourAngle(jd, dt),
    lha: moon.moonGeocentricLocalHourAngel(jd, dt, gLon),
    alt: geo
      ? moon.moonGeocentricAltitude(jd, dt, gLon, gLat)
      : moon.moonTopocentricAltitude(jd, dt, gLon, gLat, elev, PRES, TEMP, ALT_CODE[altMethod]),
    az: geo ? moon.moonGeocentricAzimuth(jd, dt, gLon, gLat) : moon.moonTopocentricAzimuth(jd, dt, gLon, gLat, elev),
    range: moonDis.moonGeocentricDistance(jd, dt, "KM"),
    au: moonDis.moonGeocentricDistance(jd, dt, "AU"),
    hp: moon.moonEquatorialHorizontalParallax(jd, dt),
    sd: moon.moonGeocentricSemidiameter(jd, dt),
    phase: moon.moonGeocentricPhaseAngle(jd, dt),
    fraction: moon.moonGeocentricDiskIlluminatedFraction(jd, dt) / 100,
    limb: moon.moonGeocentricBrightLimbAngle(jd, dt),
    elongation: moon.moonSunGeocentricElongation(jd, dt),
  };
}

/** Satu baris ephemeris pada JD masukan `jd` (TD bila scale = "TD", UT bila "UT"). */
export function ephemeris(body: Body, jd: number, observer: Observer, scale: TimeScale, altMethod: AltMethod) {
  const dt = scale === "TD" ? 0 : dynTime.deltaT(jd);
  return body === "sun" ? sunRow(jd, dt, observer, altMethod) : moonRow(jd, dt, observer, altMethod);
}

/** ΔT (detik) sebenarnya pada JD tersebut — untuk ditampilkan seperti PERSIS Times. */
export function deltaT(jd: number): number {
  return dynTime.deltaT(jd);
}
