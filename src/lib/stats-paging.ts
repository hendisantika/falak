/** Paging tabel "Pengguna terakhir aktif" di /admin; tanpa server-only agar dipakai juga oleh komponen client. */

/** Pilihan jumlah baris per halaman. */
export const RECENT_PAGE_SIZES = [25, 50, 100, 1000] as const;
export type RecentPageSize = (typeof RECENT_PAGE_SIZES)[number];

/** Panjang maksimum kata kunci pencarian nama/email. */
export const RECENT_QUERY_MAX = 100;

export type RecentPaging = {perPage: RecentPageSize; page: number; q: string};

/**
 * Normalisasi parameter URL ?per=&page=&q= menjadi ukuran halaman yang diizinkan, nomor halaman ≥ 1,
 * dan kata kunci pencarian (dipangkas, maks. RECENT_QUERY_MAX karakter).
 */
export function parseRecentPaging(per: unknown, page: unknown, q?: unknown): RecentPaging {
  const n = Number(per);
  const perPage = (RECENT_PAGE_SIZES as readonly number[]).includes(n) ? (n as RecentPageSize) : RECENT_PAGE_SIZES[0];
  const p = Math.floor(Number(page));
  const raw = Array.isArray(q) ? q[0] : q;
  const query = typeof raw === "string" ? raw.trim().slice(0, RECENT_QUERY_MAX) : "";
  return {perPage, page: Number.isFinite(p) && p >= 1 ? p : 1, q: query};
}

/** Pola ILIKE "%kata%" dengan %, _ dan \\ di-escape agar dicari apa adanya. */
export function likePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}
