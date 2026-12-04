/**
 * Kurva Visibilitas Hilal seperti tab Almanak → Kurva Visib di PERSIS Times: posisi hilal saat ghurub
 * (sumbu X = beda azimut Bulan − Matahari, sumbu Y = tinggi mar'i) beserta kurva kriteria & zona Odeh.
 * Semua posisi dari `computeKurvaVisib` (@persislabs/persis-times); PERSIS Times memakai elevasi 0.
 */
import {batasZonaOdeh, computeKurvaVisib, dazPadaTinggi, kKurvaKriteria, KURVA_DEFAULT, memenuhiMabims364G, refsFor, toMari, zonaOdeh} from "@persislabs/persis-times";
import "@/lib/delta-t";
import type {KurvaKriteria, KurvaMeta, KurvaPoint, KurvaRefs} from "@persislabs/persis-times";

export type {KurvaKriteria, KurvaMeta, KurvaPoint, KurvaRefs};
export {kKurvaKriteria, memenuhiMabims364G, zonaOdeh};

export type KurvaCityInput = {key: string; name: string; lat: number; lon: number; tz: number};

/** Maksimal lokasi pada diagram (PERSIS Times: 12). */
export const MAX_KURVA_CITIES = 12;

/** Ambang q Odeh: A ≥ 5,65; B ≥ 2; C ≥ −0,96; D di bawahnya. */
export const ODEH_THRESHOLDS = [5.65, 2, -0.96];

export function computeKurva(year: number, month: number, day: number, cities: KurvaCityInput[]) {
  return computeKurvaVisib({
    blnH: month,
    thnH: year,
    tbhHari: day,
    cities: cities.map((c) => ({key: c.key, name: c.name, prov: "", lat: c.lat, lon: c.lon, elev: 0, tz: c.tz})),
  });
}

export function kurvaRefs(points: KurvaPoint[]): KurvaRefs {
  const valid = points.filter((p) => !p.belum);
  return valid.length ? refsFor(valid) : {...KURVA_DEFAULT};
}

/** Titik [daz, tinggi mar'i]. */
export type XY = [number, number];

/**
 * Busur elongasi (setengah kanan, daz ≥ 0) dari tinggi hakiki `hMin` sampai puncaknya (tepi luar → tengah).
 * Elongasi geosentris: pusat lingkaran = Matahari diturunkan sejauh paralaks Bulan.
 */
export function elongArc(c: KurvaKriteria, refs: KurvaRefs, hMin: number): XY[] {
  const center = c.geoElong ? refs.sunAlt - refs.delta : refs.sunAlt;
  const top = center + c.elong;
  const out: XY[] = [];
  const steps = 120;
  for (let i = 0; i <= steps; i++) {
    // Rapat di dekat puncak agar busur halus.
    const h = hMin + (top - hMin) * Math.sin((i / steps) * (Math.PI / 2));
    const daz = i === steps ? 0 : dazPadaTinggi(h, c.elong, center);
    if (Number.isFinite(daz)) {
      out.push([daz, toMari(h)]);
    }
  }
  return out;
}

/**
 * Batas kriteria (setengah kanan): busur elongasi, dipotong & disambung garis datar tinggi mar'i bila
 * kriteria punya syarat tinggi — sama dengan bentuk kurva di PERSIS Times.
 */
export function criteriaBoundary(c: KurvaKriteria, refs: KurvaRefs, hMin: number, dazMax: number): XY[] {
  const arc = elongArc(c, refs, hMin);
  if (c.altMari === null) {
    return arc;
  }
  const alt = c.altMari;
  const above = arc.filter(([, y]) => y >= alt);
  // Titik potong busur dengan garis tinggi.
  const firstAbove = arc.findIndex(([, y]) => y >= alt);
  const pts: XY[] = [[dazMax, alt]];
  if (firstAbove > 0) {
    const [x0, y0] = arc[firstAbove - 1]!;
    const [x1, y1] = arc[firstAbove]!;
    const t = (alt - y0) / (y1 - y0);
    pts.push([x0 + (x1 - x0) * t, alt]);
  } else if (firstAbove < 0) {
    return [
      [dazMax, alt],
      [0, alt],
    ];
  }
  return [...pts, ...above];
}

/** Batas zona Odeh (tinggi mar'i) per beda azimut, setengah kanan, dari tepi luar ke tengah. */
export function odehBoundary(thr: number, refs: KurvaRefs, dazMax: number): XY[] {
  const out: XY[] = [];
  for (let i = 60; i >= 0; i--) {
    const daz = (dazMax * i) / 60;
    const h = batasZonaOdeh(daz, thr, refs.sunAlt, refs.moonSd);
    if (h !== null && Number.isFinite(h)) {
      out.push([daz, toMari(h)]);
    }
  }
  return out;
}
