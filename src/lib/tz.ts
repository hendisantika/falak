/**
 * Zona waktu lokasi pengguna.
 *
 * Offset disimpan dalam menit (420 = UTC+7). Offset 0 (London, Lisbon, Accra, dll.) adalah nilai sah,
 * jadi jangan pakai `offset || 420`: hanya nilai yang tidak ada atau bukan angka yang jatuh ke WIB.
 */

/** Offset bawaan: WIB (UTC+7). */
export const DEFAULT_OFFSET = 420;

/** Offset zona waktu lokasi dalam menit. */
export function tzMinutes(loc: {offset?: number | null}): number {
  return typeof loc.offset === "number" && Number.isFinite(loc.offset) ? loc.offset : DEFAULT_OFFSET;
}

/** Offset zona waktu lokasi dalam jam (mis. 7, 0, -5, 5.5). */
export function tzHours(loc: {offset?: number | null}): number {
  return tzMinutes(loc) / 60;
}

/** Label zona waktu, mis. 420 → "UTC+7", -300 → "UTC−5", 330 → "UTC+5:30". */
export function zoneLabel(offset: number): string {
  const abs = Math.abs(offset);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `UTC${offset < 0 ? "−" : "+"}${h}${m ? `:${String(m).padStart(2, "0")}` : ""}`;
}
