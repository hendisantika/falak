/**
 * "Tanggal Penting" per bulan Hijriah — sama dengan bagian Tanggal Penting di Almanak PERSIS Times —
 * dan pencarian hari raya berikutnya, mengikuti kriteria kalender yang dipilih.
 */
import {hijriFromJdn, monthInfo} from "@/lib/hijri";
import type {HijriCriteria} from "@/lib/hijri";

export type ImportantKind = "ied" | "ramadan" | "sunnah" | "forbidden";

export type ImportantRule = {title: string; from: number; to: number; kind: ImportantKind};

const AYYAMUL_BIDH: ImportantRule = {title: "Saum Ayyamul Bidh", from: 13, to: 15, kind: "sunnah"};

/** Aturan tanggal penting untuk bulan Hijriah ke-`month` (urut tanggal). */
export function importantRules(month: number): ImportantRule[] {
  switch (month) {
    case 1:
      return [
        {title: "Saum Tasu'a", from: 9, to: 9, kind: "sunnah"},
        {title: "Saum Asyura", from: 10, to: 10, kind: "sunnah"},
        AYYAMUL_BIDH,
      ];
    case 9:
      return [{title: "Awal Ramadhan", from: 1, to: 1, kind: "ramadan"}];
    case 10:
      return [
        {title: "Idul Fitri", from: 1, to: 1, kind: "ied"},
        {title: "Saum Syawal", from: 2, to: 7, kind: "sunnah"},
        AYYAMUL_BIDH,
      ];
    case 12:
      return [
        {title: "Idul Adha", from: 10, to: 10, kind: "ied"},
        {title: "Hari Tasyrik", from: 11, to: 13, kind: "forbidden"},
      ];
    default:
      return [AYYAMUL_BIDH];
  }
}

export type ImportantDate = ImportantRule & {
  /** JDN (tengah hari) tanggal awal & akhir. */
  startJdn: number;
  endJdn: number;
};

export function importantDates(criteria: HijriCriteria, year: number, month: number): ImportantDate[] {
  const info = monthInfo(criteria, year, month);
  return importantRules(info.month).map((r) => ({
    ...r,
    startJdn: info.start + r.from - 1,
    endJdn: info.start + Math.min(r.to, info.count) - 1,
  }));
}

/** Penanda per tanggal Hijriah (1..30) dalam bulan `month`. */
export function importantDayMap(month: number): Map<number, ImportantRule> {
  const map = new Map<number, ImportantRule>();
  for (const r of importantRules(month)) {
    for (let d = r.from; d <= r.to; d++) {
      map.set(d, r);
    }
  }
  return map;
}

export type Holiday = {key: "ramadan" | "fitri" | "adha"; title: string; hijri: string; jdn: number; year: number};

const HOLIDAYS: {key: Holiday["key"]; title: string; month: number; day: number; hijri: string}[] = [
  {key: "ramadan", title: "Awal Ramadhan", month: 9, day: 1, hijri: "1 Ramadhan"},
  {key: "fitri", title: "Idul Fitri", month: 10, day: 1, hijri: "1 Syawwal"},
  {key: "adha", title: "Idul Adha", month: 12, day: 10, hijri: "10 Zulhijjah"},
];

/** Awal Ramadan, Idul Fitri, dan Idul Adha berikutnya (≥ hari ini), seperti `hariRayaBerikutnya` persis-times. */
export function nextHolidays(criteria: HijriCriteria, todayJdn: number): Holiday[] {
  const {year} = hijriFromJdn(criteria, todayJdn);
  return HOLIDAYS.map((h) => {
    for (const y of [year, year + 1]) {
      const jdn = monthInfo(criteria, y, h.month).start + h.day - 1;
      if (jdn >= todayJdn) {
        return {key: h.key, title: h.title, hijri: `${h.hijri} ${y} H`, jdn, year: y};
      }
    }
    // Tidak mungkin terjadi: tahun berikutnya selalu ≥ hari ini.
    throw new Error("hari raya tidak ditemukan");
  }).sort((a, b) => a.jdn - b.jdn);
}
