/**
 * Hari libur nasional & cuti bersama Indonesia menurut SKB 3 Menteri
 * (Menteri Agama, Menteri Ketenagakerjaan, Menteri PAN-RB).
 *
 * Menambah tahun baru: salin entri dari SKB resmi (biasanya terbit September tahun sebelumnya),
 * satu baris per tanggal (rentang seperti "10–11 Maret" ditulis dua baris). Nama libur ditulis seperti di SKB.
 * Libur keagamaan Islam di SKB mengikuti ketetapan pemerintah, bisa berbeda dengan kriteria yang dipilih di PERSIS Times.
 */

export type HolidayKind = "libur" | "cuti";

export type Holiday = {date: string; name: string; kind: HolidayKind};

export type HolidayYear = {
  /** Nomor & tanggal SKB. */
  skb: string;
  /** Sumber publikasi resmi. */
  source: string;
  libur: [date: string, name: string][];
  cuti: [date: string, name: string][];
};

export const HOLIDAYS: Record<number, HolidayYear> = {
  2026: {
    skb: "SKB Menteri Agama, Menteri Ketenagakerjaan, dan Menteri PAN-RB Nomor 1497, 2, dan 5 Tahun 2025 (19 September 2025)",
    source: "https://www.setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2026",
    libur: [
      ["2026-01-01", "Tahun Baru 2026 Masehi"],
      ["2026-01-16", "Isra Mikraj Nabi Muhammad saw."],
      ["2026-02-17", "Tahun Baru Imlek 2577 Kongzili"],
      ["2026-03-19", "Hari Suci Nyepi (Tahun Baru Saka 1948)"],
      ["2026-03-21", "Idulfitri 1447 H"],
      ["2026-03-22", "Idulfitri 1447 H"],
      ["2026-04-03", "Wafat Yesus Kristus"],
      ["2026-04-05", "Kebangkitan Yesus Kristus (Paskah)"],
      ["2026-05-01", "Hari Buruh Internasional"],
      ["2026-05-14", "Kenaikan Yesus Kristus"],
      ["2026-05-27", "Iduladha 1447 H"],
      ["2026-05-31", "Hari Raya Waisak 2570 BE"],
      ["2026-06-01", "Hari Lahir Pancasila"],
      ["2026-06-16", "1 Muharam Tahun Baru Islam 1448 H"],
      ["2026-08-17", "Proklamasi Kemerdekaan"],
      ["2026-08-25", "Maulid Nabi Muhammad saw."],
      ["2026-12-25", "Kelahiran Yesus Kristus"],
    ],
    cuti: [
      ["2026-02-16", "Tahun Baru Imlek 2577 Kongzili"],
      ["2026-03-18", "Hari Suci Nyepi (Tahun Baru Saka 1948)"],
      ["2026-03-20", "Idulfitri 1447 H"],
      ["2026-03-23", "Idulfitri 1447 H"],
      ["2026-03-24", "Idulfitri 1447 H"],
      ["2026-05-15", "Kenaikan Yesus Kristus"],
      ["2026-05-28", "Iduladha 1447 H"],
      ["2026-12-24", "Kelahiran Yesus Kristus"],
    ],
  },
  2027: {
    skb: "SKB Menteri Agama, Menteri Ketenagakerjaan, dan Menteri PAN-RB Nomor 1205, 3, dan 2 Tahun 2026 (15 September 2026)",
    source: "https://setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2027",
    libur: [
      ["2027-01-01", "Tahun Baru 2027 Masehi"],
      ["2027-01-05", "Isra Mikraj Nabi Muhammad saw."],
      ["2027-02-06", "Tahun Baru Imlek 2578 Kongzili"],
      ["2027-03-08", "Hari Suci Nyepi (Tahun Baru Saka 1949)"],
      ["2027-03-10", "Idulfitri 1448 H"],
      ["2027-03-11", "Idulfitri 1448 H"],
      ["2027-03-26", "Wafat Yesus Kristus"],
      ["2027-03-28", "Hari Kebangkitan Yesus Kristus (Paskah)"],
      ["2027-05-01", "Hari Buruh Internasional"],
      ["2027-05-06", "Kenaikan Yesus Kristus"],
      ["2027-05-17", "Iduladha 1448 H"],
      ["2027-05-20", "Hari Raya Waisak 2571 BE"],
      ["2027-06-01", "Hari Lahir Pancasila"],
      ["2027-06-06", "1 Muharam Tahun Baru Islam 1449 H"],
      ["2027-08-15", "Maulid Nabi Muhammad saw."],
      ["2027-08-17", "Proklamasi Kemerdekaan"],
      ["2027-12-25", "Kelahiran Yesus Kristus (Natal)"],
      // 27 Rajab 1449 H: Isra Mikraj jatuh dua kali di 2027.
      ["2027-12-26", "Isra Mikraj Nabi Muhammad saw."],
    ],
    cuti: [
      ["2027-02-05", "Tahun Baru Imlek 2578 Kongzili"],
      ["2027-03-09", "Idulfitri 1448 H"],
      ["2027-03-12", "Idulfitri 1448 H"],
      ["2027-03-15", "Idulfitri 1448 H"],
      ["2027-03-25", "Wafat Yesus Kristus"],
      ["2027-05-18", "Iduladha 1448 H"],
      ["2027-05-19", "Hari Raya Waisak 2571 BE"],
      ["2027-12-24", "Kelahiran Yesus Kristus (Natal)"],
    ],
  },
};

/** Libur & cuti bersama setahun per tanggal "YYYY-MM-DD"; null bila SKB tahun itu belum ada di data. */
export function holidaysOf(year: number): Map<string, Holiday[]> | null {
  const y = HOLIDAYS[year];
  if (!y) {
    return null;
  }
  const map = new Map<string, Holiday[]>();
  const add = (date: string, name: string, kind: HolidayKind) => map.set(date, [...(map.get(date) ?? []), {date, name, kind}]);
  y.libur.forEach(([d, n]) => add(d, n, "libur"));
  y.cuti.forEach(([d, n]) => add(d, n, "cuti"));
  return map;
}

export const HOLIDAY_YEARS = Object.keys(HOLIDAYS).map(Number);
