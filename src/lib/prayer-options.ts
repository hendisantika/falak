/**
 * Konstanta waktu shalat untuk UI (label, urutan, pilihan metode).
 * Dipisah dari `prayer.ts` agar modal Pengaturan di app shell tidak memuat mesin perhitungan.
 */
import {PrayerMethod} from "@persislabs/persis-times";
import "@/lib/delta-t";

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

/** Definisi awal waktu Duha. PERSIS Times: Syuruq + 15 menit. */
export type DuhaRule = "syuruk15" | "alt35" | "alt45" | "quarter";

export const DUHA_OPTIONS: {id: DuhaRule; label: string; description: string}[] = [
  {id: "syuruk15", label: "Syuruq + 15 menit (seperti PERSIS Times)", description: "Duha = 15 menit setelah Matahari terbit."},
  {id: "alt35", label: "Tinggi Matahari +3,5°", description: "Duha saat Matahari setinggi 3°30′ di atas ufuk timur (dipakai Kemenag RI)."},
  {id: "alt45", label: "Tinggi Matahari +4,5°", description: "Duha saat Matahari setinggi 4°30′ di atas ufuk timur."},
  {id: "quarter", label: "Seperempat siang", description: "Duha = Syuruq + ¼ lama siang (Syuruq–Magrib)."},
];

/** Definisi singkat untuk tooltip header kolom. */
export const PRAYER_HINTS: Partial<Record<PrayerKey, string>> = {
  syuruk: "Matahari terbit: batas akhir waktu Subuh, bukan waktu shalat.",
  duha: "Awal waktu Duha; definisinya bisa dipilih di Pengaturan → Waktu Shalat.",
  nisfuLail:
    "Akhir waktu Isya = pertengahan malam antara Magrib dan Subuh (Nisful Lail). Sebagian ulama memakai tengah malam antara ghurub dan terbit, atau sepertiga malam.",
};

/** Waktu yang punya ihtiyath sendiri (Duha memakai ihtiyath Syuruq, Akhir Isya memakai Magrib). */
export type IhtiyathKey = "subuh" | "syuruk" | "zuhur" | "asar" | "magrib" | "isya";

export const IHTIYATH_KEYS: IhtiyathKey[] = ["subuh", "syuruk", "zuhur", "asar", "magrib", "isya"];

export const CUSTOM_METHOD = "custom";

/**
 * Metode pengganti Subuh & Isya di lintang tinggi, saat Matahari tidak mencapai sudut fajar/syafak
 * (mis. Eropa utara di musim panas). PERSIS Times tidak memakai pengganti (tampil "-").
 */
export type HighLatitudeRule = "none" | "aqrab" | "nisf" | "sabu" | "angle";

export const HIGH_LATITUDE_OPTIONS: {id: HighLatitudeRule; label: string; description: string}[] = [
  {id: "none", label: "Tanpa pengganti (seperti PERSIS Times)", description: "Waktu yang tidak terjadi ditampilkan \"-\"."},
  {
    id: "aqrab",
    label: "Aqrab al-Bilad (lintang 45°)",
    description: "Subuh & Isya dihitung pada lintang 45° terdekat dengan bujur dan zona waktu yang sama.",
  },
  {id: "nisf", label: "Nisful Lail (pertengahan malam)", description: "Isya & Subuh = tengah malam antara Magrib dan Syuruq."},
  {
    id: "sabu",
    label: "Sub'ul Lail (sepertujuh malam)",
    description: "Isya = Magrib + 1/7 malam, Subuh = Syuruq − 1/7 malam.",
  },
  {
    id: "angle",
    label: "Berbasis sudut (sudut/60 malam)",
    description: "Isya = Magrib + (sudut Isya/60) malam, Subuh = Syuruq − (sudut Subuh/60) malam.",
  },
];

/**
 * Koreksi sudut metode bawaan persis-times 0.1.x. ISNA (Fiqh Council of North America) memakai
 * Subuh 15° dan Isya 15°, seperti praytimes.org dan library adhan; library menulis 18°/18°.
 */
export const METHOD_ANGLE_FIXES: Record<string, {hmSubuh: number; hmIsya: number}> = {
  "Islamic Society of North America": {hmSubuh: -15, hmIsya: -15},
};

/** Metode bawaan PERSIS Times dengan koreksi sudut di atas. */
export const PREDEFINED_METHODS: PrayerMethod[] = PrayerMethod.predefined.map((m) => {
  const fix = METHOD_ANGLE_FIXES[m.name];
  return fix ? PrayerMethod.custom(m.name, fix.hmSubuh, fix.hmIsya) : m;
});

/** Pilihan metode: 9 metode bawaan PERSIS Times + kustom. */
export const METHOD_OPTIONS = [
  ...PREDEFINED_METHODS.map((m) => ({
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
