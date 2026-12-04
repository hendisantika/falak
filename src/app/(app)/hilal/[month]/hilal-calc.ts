import {NutationCalculator} from "@persislabs/persis-times";
import "@/lib/delta-t";

import {dms, jdToDate} from "@/lib/astro/time";
import type {ExportTable} from "@/lib/export";
import type {HisabAwalBulanResult} from "@/lib/hilal";
import moment from "@/lib/moment";

export type Field = {label: string; value: string};
export type Section = {title: string; fields: Field[]};

/** Sudut bertanda seperti PERSIS Times: +257°22'45.93". */
export function deg(v: number | null | undefined, fixed = 2): string {
  if (v === null || v === undefined || !Number.isFinite(v)) {
    return "-";
  }
  return (v >= 0 ? "+" : "") + dms(v, fixed);
}

const nutation = new NutationCalculator();

/**
 * Bujur ekliptika sejati Bulan. persis-times 0.1.x mengisi `longitudeTrue` dengan nilai apparent
 * (sudah termasuk nutasi Δψ), jadi bila keduanya sama, True = Apparent − Δψ (Meeus bab 22 & 47).
 */
export function moonTrueLongitude(trueLon: number, apparentLon: number, jd: number): number {
  if (trueLon !== apparentLon) {
    return trueLon;
  }
  return (((apparentLon - nutation.nutationInLongitude(jd)) % 360) + 360) % 360;
}

/** JD (UT) → waktu lokal (offset menit). */
export function localTime(jd: number | null | undefined, offset: number, format = "HH:mm:ss"): string {
  if (jd === null || jd === undefined || !Number.isFinite(jd)) {
    return "-";
  }
  // Dibulatkan ke detik terdekat, seperti PERSIS Times.
  return moment(Math.round(jdToDate(jd).getTime() / 1000) * 1000)
    .utcOffset(offset)
    .format(format);
}

/** Jam desimal lokal → HH:mm:ss. */
export function hoursToTime(h: number | null | undefined): string {
  if (h === null || h === undefined || !Number.isFinite(h)) {
    return "-";
  }
  const s = Math.round(h * 3600);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(s / 3600) % 24)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

/** Umur Bulan saat ghurub (jam). Negatif = ijtimak terjadi setelah Matahari terbenam. */
export function moonAge(hours: number): string {
  if (!Number.isFinite(hours)) {
    return "-";
  }
  return hours < 0 ? `−${hoursToTime(-hours)} (belum ijtimak saat ghurub)` : hoursToTime(hours);
}

export function zoneName(offset: number): string {
  return ({420: "WIB", 480: "WITA", 540: "WIT"} as Record<number, string>)[offset] ?? `UTC${offset >= 0 ? "+" : ""}${offset / 60}`;
}

export const STATUS = {
  visible: (v: number) => (v === 1 ? "✓ Visible" : "✗ Not Visible"),
  wujud: (v: number) => (v === 1 ? "✓ Wujud" : "✗ Tidak wujud"),
};

/** Bagian-bagian hasil hisab awal bulan (urutan & label mengikuti PERSIS Times). */
export function hisabSections(r: HisabAwalBulanResult, offset: number, view: {sun: "geo" | "topo"; moon: "geo" | "topo"}) {
  const z = zoneName(offset);
  const date = "dddd, D MMMM YYYY";
  const time: Section = {
    title: "Ijtimak, Ghurub & Best Time",
    fields: [
      {label: "Tanggal Perhitungan", value: localTime(r.sunsetJD, offset, date)},
      {label: "Ijtimak Geosentris", value: `${localTime(r.geojdIjtimak, offset, date + " HH:mm:ss")} ${z}`},
      {label: "Ijtimak Toposentris", value: `${localTime(r.topojdIjtimak, offset, date + " HH:mm:ss")} ${z}`},
      {label: "Ghurub Matahari", value: `${localTime(r.sunsetJD, offset)} ${z}`},
      {label: "Ghurub Bulan", value: r.moonsetJD ? `${localTime(r.moonsetJD, offset)} ${z}` : "Tidak terbenam"},
      // Best Time (Yallop: ghurub + 4/9 lag) tidak berlaku bila Bulan terbenam lebih dulu (lag ≤ 0).
      {
        label: "Best Time",
        value:
          r.moonsetJD !== null && r.moonsetJD !== undefined && r.moonsetJD <= r.sunsetJD
            ? "- (Bulan terbenam lebih dulu)"
            : r.hilal.bestTime === null
              ? "-"
              : `${hoursToTime(r.hilal.bestTime)} ${z}`,
      },
      {label: "Umur Bulan", value: moonAge((r.sunsetJD - r.geojdIjtimak) * 24)},
    ],
  };

  const sg = r.sunGeo;
  const st = r.sunTopo;
  const sun: Section = {
    title: `Matahari (${view.sun === "geo" ? "Geosentris" : "Toposentris"})`,
    fields:
      view.sun === "geo"
        ? [
            {label: "True Longitude", value: deg(sg.longitudeTrue)},
            {label: "True Latitude", value: deg(sg.latitudeTrue)},
            {label: "Apparent Longitude", value: deg(sg.longitudeApparent)},
            {label: "Apparent Latitude", value: deg(sg.latitudeApparent)},
            {label: "Right Ascension", value: deg(sg.rightAscension)},
            {label: "Declination", value: deg(sg.declination)},
            {label: "GHA", value: deg(sg.greenwichHourAngle)},
            {label: "LHA", value: deg(sg.localHourAngle)},
            {label: "Azimuth", value: deg(sg.azimuth)},
            {label: "Altitude", value: deg(sg.altitude)},
            {label: "Jarak (KM)", value: sg.distanceKm.toFixed(1)},
            {label: "Semi Diameter", value: deg(sg.semidiameter)},
            {label: "Horizontal Parallax", value: deg(sg.horizontalParallax)},
          ]
        : [
            {label: "Apparent Longitude", value: deg(st.longitudeApparent)},
            {label: "Apparent Latitude", value: deg(st.latitudeApparent)},
            {label: "Right Ascension", value: deg(st.rightAscension)},
            {label: "Declination", value: deg(st.declination)},
            {label: "GHA", value: deg(st.greenwichHourAngle)},
            {label: "LHA", value: deg(st.localHourAngle)},
            {label: "Azimuth", value: deg(st.azimuth)},
            {label: "Altitude Airless (atas/tengah/bawah)", value: [st.altitudeAirlessUpper, st.altitudeAirlessCenter, st.altitudeAirlessLower].map((v) => deg(v)).join(" / ")},
            {label: "Altitude Apparent (atas/tengah/bawah)", value: [st.altitudeApparentUpper, st.altitudeApparentCenter, st.altitudeApparentLower].map((v) => deg(v)).join(" / ")},
            {label: "Altitude Observed (atas/tengah/bawah)", value: [st.altitudeObserveredUpper, st.altitudeObserveredCenter, st.altitudeObserveredLower].map((v) => deg(v)).join(" / ")},
            {label: "Semi Diameter", value: deg(st.semidiameter)},
          ],
  };

  const mg = r.moonGeo;
  const mt = r.moonTopo;
  const h = r.hilal;
  const moon: Section = {
    title: `Bulan (${view.moon === "geo" ? "Geosentris" : "Toposentris"})`,
    fields:
      view.moon === "geo"
        ? [
            {label: "True Longitude", value: deg(moonTrueLongitude(mg.longitudeTrue, mg.longitudeApparent, r.sunsetJD))},
            {label: "True Latitude", value: deg(mg.latitudeTrue)},
            {label: "Apparent Longitude", value: deg(mg.longitudeApparent)},
            {label: "Apparent Latitude", value: deg(mg.latitudeApparent)},
            {label: "Right Ascension", value: deg(mg.rightAscension)},
            {label: "Declination", value: deg(mg.declination)},
            {label: "GHA", value: deg(mg.greenwichHourAngle)},
            {label: "LHA", value: deg(mg.localHourAngle)},
            {label: "Azimuth", value: deg(mg.azimuth)},
            {label: "Altitude", value: deg(mg.altitude)},
            {label: "Illumination Fraction", value: `${mg.diskIlluminationFraction.toFixed(2)}%`},
            {label: "Phase Angle", value: deg(mg.phaseAngle)},
            {label: "Bright Limb Angle", value: deg(mg.brightLimbAngle)},
            {label: "Elongasi (Geo)", value: deg(h.elongationGeo)},
            {label: "Crescent Width (Geo)", value: deg(h.crescentWidthGeo)},
            {label: "Rel. Altitude (Geo)", value: deg(h.relativeAltitudeGeo)},
            {label: "Jarak (KM)", value: mg.distanceKm.toFixed(1)},
            {label: "Semi Diameter", value: deg(mg.semidiameter)},
            {label: "Horizontal Parallax", value: deg(mg.horizontalParallax)},
          ]
        : [
            {label: "Apparent Longitude", value: deg(mt.longitudeApparent)},
            {label: "Apparent Latitude", value: deg(mt.latitudeApparent)},
            {label: "Right Ascension", value: deg(mt.rightAscension)},
            {label: "Declination", value: deg(mt.declination)},
            {label: "GHA", value: deg(mt.greenwichHourAngle)},
            {label: "LHA", value: deg(mt.localHourAngle)},
            {label: "Azimuth", value: deg(mt.azimuth)},
            {label: "Altitude Airless (atas/tengah/bawah)", value: [mt.altitudeAirlessUpper, mt.altitudeAirlessCenter, mt.altitudeAirlessLower].map((v) => deg(v)).join(" / ")},
            {label: "Altitude Apparent (atas/tengah/bawah)", value: [mt.altitudeApparentUpper, mt.altitudeApparentCenter, mt.altitudeApparentLower].map((v) => deg(v)).join(" / ")},
            {label: "Altitude Observed (atas/tengah/bawah)", value: [mt.altitudeObservedUpper, mt.altitudeObservedCenter, mt.altitudeObservedLower].map((v) => deg(v)).join(" / ")},
            {label: "Illumination Fraction", value: `${mt.diskIlluminationFraction.toFixed(2)}%`},
            {label: "Phase Angle", value: deg(mt.phaseAngle)},
            {label: "Bright Limb Angle", value: deg(mt.brightLimbAngle)},
            {label: "Elongasi (Topo)", value: deg(h.elongationTopo)},
            {label: "Crescent Width (Topo)", value: deg(h.crescentWidthTopo)},
            {label: "Rel. Altitude (Topo)", value: deg(h.relativeAltitudeTopo)},
            {label: "Semi Diameter", value: deg(mt.semidiameter)},
            {label: "Horizontal Parallax", value: deg(mt.horizontalParallax)},
          ],
  };

  const criteria: Section = {
    title: "Kriteria Awal Bulan",
    fields: [
      {label: "MABIMS (PERSIS)", value: STATUS.visible(r.imkanMabimsStatus)},
      {label: "Turki/KHGT", value: STATUS.visible(r.imkanTurkiStatus)},
      {label: "Wujudul Hilal", value: STATUS.wujud(r.wujudHilalStatus)},
      {label: "Range-q Odeh", value: h.qOdeh.toFixed(4)},
    ],
  };

  return {time, sun, moon, criteria};
}

/** Sections → teks untuk diunduh. */
/** Satu tabel per bagian (CSV / sheet Excel). */
export function sectionsToTables(meta: [string, string][], sections: Section[]): ExportTable[] {
  return [
    {name: "Keterangan", meta},
    ...sections.map((s) => ({name: s.title, header: ["Besaran", "Nilai"], rows: s.fields.map((f) => [f.label, f.value])})),
  ];
}

export function sectionsToText(header: string[], sections: Section[]): string {
  const w = Math.max(...sections.flatMap((s) => s.fields.map((f) => f.label.length)));
  return [
    ...header,
    ...sections.flatMap((s) => ["", `== ${s.title} ==`, ...s.fields.map((f) => `${f.label.padEnd(w)} : ${f.value}`)]),
  ].join("\n");
}
