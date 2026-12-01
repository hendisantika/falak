import type {Metadata} from "next";

const MONTH_NAMES = [
  "Muharram",
  "Shafar",
  "Rabiul Awal",
  "Rabiul Akhir",
  "Jumadil Awal",
  "Jumadil Akhir",
  "Rajab",
  "Sya'ban",
  "Ramadhan",
  "Syawal",
  "Dzulqa'dah",
  "Dzulhijah",
];

/** Judul halaman hilal dari param `[month]` (format `tahun-bulan`). */
export async function hilalMetadata(params: Promise<{month: string}>, suffix = ""): Promise<Metadata> {
  const {month} = await params;
  const match = decodeURIComponent(month).match(/^(\d{1,4})-(\d{1,2})$/);
  const name = match && MONTH_NAMES[Number(match[2]) - 1];
  return {title: name ? `Hilal ${name} ${match[1]}${suffix}` : "Hilal"};
}
