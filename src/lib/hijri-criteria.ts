/**
 * Konstanta kalender Hijriah untuk UI (kriteria & nama bulan).
 * Dipisah dari `hijri.ts` agar modal Pengaturan di app shell tidak memuat mesin perhitungan.
 */
export type HijriCriteria = "MABIMS" | "WH" | "TURKI" | "UQ";

export const HIJRI_CRITERIA: {id: HijriCriteria; label: string; description: string}[] = [
  {
    id: "MABIMS",
    label: "MABIMS (PERSIS)",
    description:
      "Kriteria PERSIS — IR MABIMS baru yang dipakai Dewan Hisab dan Rukyat PP PERSIS dan menjadi default PERSIS Times: tinggi mar'i ≥ 3° & elongasi ≥ 6,4° saat ghurub di salah satu dari 6 titik acuan",
  },
  {id: "WH", label: "Wujud Hilal", description: "Wujudul Hilal: ijtimak sebelum ghurub & bulan di atas ufuk (Yogyakarta)"},
  {id: "TURKI", label: "Turki/KHGT", description: "Kalender Hijriah Global Tunggal: tinggi ≥ 5° & elongasi ≥ 8° di mana pun sebelum 00 UT"},
  {id: "UQ", label: "Ummul Qura", description: "Ummul Qura: ijtimak sebelum ghurub & bulan terbenam setelah matahari di Makkah"},
];

/** Kriteria PERSIS (pilihan pertama, sama dengan default PERSIS Times). */
export const DEFAULT_CRITERIA: HijriCriteria = "MABIMS";

export function isHijriCriteria(value: unknown): value is HijriCriteria {
  return HIJRI_CRITERIA.some((c) => c.id === value);
}

export function criteriaLabel(c: HijriCriteria): string {
  return HIJRI_CRITERIA.find((x) => x.id === c)?.label ?? c;
}

/** Nama bulan Hijriah (ejaan PERSIS Times). */
export const HIJRI_MONTHS = [
  "Al-Muharram",
  "Shafar",
  "Rabiul Awwal",
  "Rabiul Akhir",
  "Jumadal Ula",
  "Jumadal Akhirah",
  "Rajab",
  "Syaban",
  "Ramadhan",
  "Syawwal",
  "Zulqadah",
  "Zulhijjah",
];

export const HIJRI_MONTHS_ARABIC = [
  "مُحَرَّم",
  "صَفَر",
  "رَبِيع الأَوَّل",
  "رَبِيع الآخِر",
  "جُمَادَى الأُولَى",
  "جُمَادَى الآخِرَة",
  "رَجَب",
  "شَعْبَان",
  "رَمَضَان",
  "شَوَّال",
  "ذُو القَعْدَة",
  "ذُو الحِجَّة",
];
