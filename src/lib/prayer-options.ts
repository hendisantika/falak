/**
 * Konstanta waktu shalat untuk UI (label, urutan, pilihan metode).
 * Dipisah dari `prayer.ts` agar modal Pengaturan di app shell tidak memuat mesin perhitungan.
 */
import {PrayerMethod} from "@persislabs/persis-times";

export type PrayerKey = "subuh" | "syuruk" | "duha" | "zuhur" | "asar" | "magrib" | "isya" | "nisfuLail";

/** Urutan & label mengikuti PERSIS Times. */
export const PRAYER_KEYS: PrayerKey[] = ["subuh", "syuruk", "duha", "zuhur", "asar", "magrib", "isya", "nisfuLail"];

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  subuh: "Subuh",
  syuruk: "Syuruq",
  duha: "Duha",
  zuhur: "Zuhur",
  asar: "Asar",
  magrib: "Magrib",
  isya: "Isya",
  nisfuLail: "Akhir Isya",
};

/** Waktu yang punya ihtiyath sendiri (Duha memakai ihtiyath Syuruq, Akhir Isya memakai Magrib). */
export type IhtiyathKey = "subuh" | "syuruk" | "zuhur" | "asar" | "magrib" | "isya";

export const IHTIYATH_KEYS: IhtiyathKey[] = ["subuh", "syuruk", "zuhur", "asar", "magrib", "isya"];

export const CUSTOM_METHOD = "custom";

/** Pilihan metode: 9 metode bawaan PERSIS Times + kustom. */
export const METHOD_OPTIONS = [
  ...PrayerMethod.predefined.map((m) => ({
    id: m.name,
    label: m.isyaBerbasisInterval
      ? `${m.name} (subuh ${m.hmSubuh}°, isya ${m.isyaMenitSetelahMagrib} menit setelah magrib)`
      : `${m.name} (subuh ${m.hmSubuh}°, isya ${m.hmIsya}°)`,
  })),
  {id: CUSTOM_METHOD, label: "Kustom (atur sudut sendiri)"},
];

/** Nama metode untuk ditampilkan. */
export function methodName(setting: {method: string; subuhAngle: number; isyaAngle: number}): string {
  return setting.method === CUSTOM_METHOD
    ? `Kustom (subuh ${setting.subuhAngle}°, isya ${setting.isyaAngle}°)`
    : setting.method;
}
