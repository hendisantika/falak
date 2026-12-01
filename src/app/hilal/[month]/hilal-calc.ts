import base from "astronomia/base";

import {R2D} from "@/lib/astro/horison";
import {hms, jdToDate} from "@/lib/astro/time";
import moment from "@/lib/moment";

import type {HilalInstance} from "./hilal-month-shell";

export type HilalCalcResult = {
  sunSet: number;
  moonSet: number;
  age: number;
  duration: number;
  elongation: number;
  fraction: number;
  limb: number;
  sunPos: {az: number; alt: number};
  moonPos: {az: number; alt: number};
};

export type HilalRow = {
  date: string;
  sunSet: string;
  moonSet: string;
  age: string;
  duration: string;
  moonAlt: number;
  moonAz: number;
  sunAz: number;
  elongation: number;
  fraction: number;
  limb: number;
};

/** Data hilal saat matahari terbenam untuk satu lokasi (offset menit). */
export function hilalRow(
  hilal: HilalInstance,
  globe: object,
  day: number,
  method: object,
  offset: number,
): HilalRow {
  const info = hilal.calc(globe, day, method) as HilalCalcResult;
  const sunSet = jdToDate(info.sunSet);
  return {
    date: moment(sunSet).utcOffset(offset).format("YYYY-MM-DD"),
    sunSet: moment(sunSet).utcOffset(offset).format("HH:mm:ss"),
    moonSet: moment(jdToDate(info.moonSet)).utcOffset(offset).format("HH:mm:ss"),
    age: info.age > 0 ? hms(info.age * 24, 0, true) : "-",
    duration: info.duration > 0 ? hms(info.duration * 24, 0, true) : "-",
    moonAlt: info.moonPos.alt * R2D,
    moonAz: base.pmod(info.moonPos.az * R2D + 180, 360),
    sunAz: base.pmod(info.sunPos.az * R2D + 180, 360),
    elongation: info.elongation * R2D,
    fraction: info.fraction * 100,
    limb: info.limb * R2D - 180,
  };
}

export const HILAL_COLUMNS: {key: keyof HilalRow; label: string}[] = [
  {key: "date", label: "Tanggal"},
  {key: "sunSet", label: "Sunset"},
  {key: "sunAz", label: "Az Matahari"},
  {key: "moonAz", label: "Az Bulan"},
  {key: "moonAlt", label: "Alt Bulan"},
  {key: "elongation", label: "Elongasi"},
  {key: "age", label: "Umur Bulan"},
  {key: "fraction", label: "FIB(%)"},
  {key: "limb", label: "Bright Limb"},
  {key: "moonSet", label: "Moonset"},
  {key: "duration", label: "Lama Bulan"},
];

export function cell(val: string | number): string {
  return (typeof val === "number" ? val.toFixed(6) : val).padStart(15, " ");
}

export function conjunctionInfo(hilal: HilalInstance) {
  return hilal.info() as {conjunction: number; meeusConjunction: number; equatorConjunction: number};
}

export function fmtUT(jd: number, offset?: number): string {
  const m = moment(jdToDate(jd));
  return (offset === undefined ? m.utc() : m.utcOffset(offset)).format("YYYY-MM-DD HH:mm:ss.S");
}
