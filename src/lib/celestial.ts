/**
 * Bola Langit seperti menu Bola Langit di PERSIS Times: posisi apparent geosentris Matahari/Bulan
 * (λ, β, α, δ, sudut jam, Az, h) dari @persislabs/persis-times dengan ΔT otomatis, LST dari tanggal,
 * jam UT & bujur pengamat, serta konversi koordinat horizon ↔ ekuator ↔ ekliptika untuk "bintang".
 */
import {NutationAndObliquity, SunFunction} from "@persislabs/persis-times";

import {deltaT, ephemeris} from "@/lib/ephemeris";

export type SphereMode = "horizon" | "equator" | "ecliptic";
export type SphereObject = "star" | "sun" | "moon" | "both";
export type BodyId = "star" | "sun" | "moon";

export type BodyPosition = {
  id: BodyId;
  /** Bujur & lintang ekliptika (derajat). */
  lambda: number;
  beta: number;
  /** Asensiorekta (derajat) & deklinasi. */
  ra: number;
  dec: number;
  /** Sudut jam lokal (derajat, 0..360, positif ke barat). */
  ha: number;
  az: number;
  alt: number;
  /** Lama di atas ufuk (jam); null bila sirkumpolar / tidak pernah terbit. */
  dayLength: number | null;
  /** true = selalu di atas ufuk, false = tidak pernah terbit (hanya bila dayLength null). */
  alwaysUp: boolean;
};

export type SphereState = {
  jd: number;
  deltaT: number;
  /** Local apparent sidereal time (derajat). */
  lst: number;
  /** Kemiringan ekliptika sejati ε (derajat). */
  eps: number;
  bodies: BodyPosition[];
};

const RAD = Math.PI / 180;
const sun = new SunFunction();
const nut = new NutationAndObliquity();

export const norm360 = (x: number) => ((x % 360) + 360) % 360;

/** Ekuator (α, δ) → ekliptika (λ, β). */
export function eqToEcl(ra: number, dec: number, eps: number) {
  const a = ra * RAD, d = dec * RAD, e = eps * RAD;
  const lambda = Math.atan2(Math.sin(a) * Math.cos(e) + Math.tan(d) * Math.sin(e), Math.cos(a));
  const beta = Math.asin(Math.sin(d) * Math.cos(e) - Math.cos(d) * Math.sin(e) * Math.sin(a));
  return {lambda: norm360(lambda / RAD), beta: beta / RAD};
}

/** Ekliptika (λ, β) → ekuator (α, δ). */
export function eclToEq(lambda: number, beta: number, eps: number) {
  const l = lambda * RAD, b = beta * RAD, e = eps * RAD;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  return {ra: norm360(ra / RAD), dec: dec / RAD};
}

/** Horizon (Az dari utara ke timur, h) → sudut jam & deklinasi. */
export function horToEq(az: number, alt: number, lat: number) {
  const A = az * RAD, h = alt * RAD, f = lat * RAD;
  const dec = Math.asin(Math.sin(f) * Math.sin(h) + Math.cos(f) * Math.cos(h) * Math.cos(A));
  const ha = Math.atan2(-Math.sin(A) * Math.cos(h), Math.cos(f) * Math.sin(h) - Math.sin(f) * Math.cos(h) * Math.cos(A));
  return {ha: norm360(ha / RAD), dec: dec / RAD};
}

/** Sudut jam & deklinasi → horizon. */
export function eqToHor(ha: number, dec: number, lat: number) {
  const H = ha * RAD, d = dec * RAD, f = lat * RAD;
  const alt = Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H));
  const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.cos(f) * Math.sin(d) - Math.sin(f) * Math.cos(d) * Math.cos(H));
  return {az: norm360(az / RAD), alt: alt / RAD};
}

/** Lama di atas tinggi `h0` untuk deklinasi `dec` (jam). */
function aboveHorizon(dec: number, lat: number, h0: number): {dayLength: number | null; alwaysUp: boolean} {
  const f = lat * RAD, d = dec * RAD;
  const cosH = (Math.sin(h0 * RAD) - Math.sin(f) * Math.sin(d)) / (Math.cos(f) * Math.cos(d));
  if (cosH <= -1) {
    return {dayLength: null, alwaysUp: true};
  }
  if (cosH >= 1) {
    return {dayLength: null, alwaysUp: false};
  }
  return {dayLength: (2 * Math.acos(cosH)) / RAD / 15, alwaysUp: false};
}

/** Tinggi terbit/terbenam: Matahari −0°50′ (refraksi + semidiameter), lainnya 0°. */
const H0: Record<BodyId, number> = {sun: -0.8333, moon: 0, star: 0};

export type SphereInput = {
  jd: number;
  lat: number;
  lon: number;
  object: SphereObject;
  star: {az: number; alt: number};
};

export function sphereState({jd, lat, lon, object, star}: SphereInput): SphereState {
  const dt = deltaT(jd);
  const lst = norm360(sun.greenwichApparentSiderialTime(jd, dt) + lon);
  const eps = nut.trueObliquityOfEcliptic(jd, dt);
  const obs = {lat, lon, height: 0};
  const ids: BodyId[] = object === "both" ? ["sun", "moon"] : [object];
  const bodies = ids.map((id): BodyPosition => {
    if (id === "star") {
      const {ha, dec} = horToEq(star.az, star.alt, lat);
      const ra = norm360(lst - ha);
      const {lambda, beta} = eqToEcl(ra, dec, eps);
      return {id, lambda, beta, ra, dec, ha, az: norm360(star.az), alt: star.alt, ...aboveHorizon(dec, lat, H0.star)};
    }
    const r = ephemeris(id, jd, obs, "UT", "g");
    return {id, lambda: r.lon, beta: r.lat, ra: r.ra, dec: r.dec, ha: norm360(r.lha), az: r.az, alt: r.alt, ...aboveHorizon(r.dec, lat, H0[id])};
  });
  return {jd, deltaT: dt, lst, eps, bodies};
}

/** Jam desimal → "16j35m" (dibulatkan ke menit terdekat). */
export function formatHm(hours: number, signed = false): string {
  const sign = hours < 0 ? "−" : signed ? "+" : "";
  const total = Math.round(Math.abs(hours) * 60);
  return `${sign}${Math.floor(total / 60)}j${String(total % 60).padStart(2, "0")}m`;
}

/** Sudut jam: 0–24j, atau B+/T− (±12j; positif = barat meridian). */
export function formatHa(ha: number, signedFormat: boolean): string {
  if (!signedFormat) {
    return formatHm(norm360(ha) / 15);
  }
  const h = (norm360(ha + 180) - 180) / 15;
  return `${formatHm(Math.abs(h))} ${h >= 0 ? "B" : "T"}`;
}

export function formatDeg(v: number, digits = 1): string {
  return `${v.toFixed(digits).replace("-", "−")}°`;
}

/** Lintang ekliptika: detik busur bila < 1′ (seperti Matahari di PERSIS Times). */
export function formatBeta(v: number): string {
  return Math.abs(v) < 1 / 60 ? `${(v * 3600).toFixed(2).replace("-", "−")}″` : formatDeg(v);
}

export function formatDayLength(b: BodyPosition): string {
  return b.dayLength === null ? (b.alwaysUp ? "Selalu di atas ufuk" : "Tidak terbit") : formatHm(b.dayLength);
}

export const BODY_LABEL: Record<BodyId, string> = {star: "Bintang", sun: "Matahari", moon: "Bulan"};

/** Tanggal ekuinoks/solstis (perkiraan, jam 12:00 UT). */
export const SEASON_PRESETS = [
  {label: "Ekuinoks Mar", month: 3, day: 20},
  {label: "Solstis Jun", month: 6, day: 21},
  {label: "Ekuinoks Sep", month: 9, day: 23},
  {label: "Solstis Des", month: 12, day: 22},
];
