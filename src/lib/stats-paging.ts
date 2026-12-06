/** Paging tabel "Pengguna terakhir aktif" di /admin; tanpa server-only agar dipakai juga oleh komponen client. */

/** Pilihan jumlah baris per halaman. */
export const RECENT_PAGE_SIZES = [25, 50, 100, 1000] as const;
export type RecentPageSize = (typeof RECENT_PAGE_SIZES)[number];

/** Normalisasi parameter URL ?per=&page= menjadi ukuran halaman yang diizinkan & nomor halaman ≥ 1. */
export function parseRecentPaging(per: unknown, page: unknown): {perPage: RecentPageSize; page: number} {
  const n = Number(per);
  const perPage = (RECENT_PAGE_SIZES as readonly number[]).includes(n) ? (n as RecentPageSize) : RECENT_PAGE_SIZES[0];
  const p = Math.floor(Number(page));
  return {perPage, page: Number.isFinite(p) && p >= 1 ? p : 1};
}
