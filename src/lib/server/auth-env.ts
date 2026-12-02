/**
 * Konfigurasi login yang aman dipakai di proxy.ts (tanpa impor database / server-only).
 */
export const SESSION_COOKIE = "falak_session";
export const SESSION_TTL = 60 * 60 * 24 * 30;

/** Login aktif hanya bila semua env sudah diset; tanpa itu seluruh situs tetap terbuka (mis. dev lokal). */
export function authEnabled(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      (process.env.SESSION_PASSWORD?.length ?? 0) >= 32 &&
      process.env.DATABASE_URL,
  );
}
