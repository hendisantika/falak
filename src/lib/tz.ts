/**
 * Zona waktu lokasi pengguna.
 *
 * Offset disimpan dalam menit (420 = UTC+7). Offset 0 (London, Lisbon, Accra, dll.) adalah nilai sah,
 * jadi jangan pakai `offset || 420`: hanya nilai yang tidak ada atau bukan angka yang jatuh ke WIB.
 *
 * Zona yang memakai Daylight Saving Time (mis. Europe/Berlin: CET UTC+1, CEST UTC+2) dihitung per tanggal
 * dari basis data IANA milik browser (`Intl.DateTimeFormat`), jadi jadwal Juni memakai UTC+2. Offset
 * tersimpan hanya dipakai bila nama zona tidak dikenal.
 */
import {jdnToUtcMs, monthStart, normalizeHijri} from "@/lib/hijri";

/** Offset bawaan: WIB (UTC+7). */
export const DEFAULT_OFFSET = 420;

type Zoned = {offset?: number | null; timezone?: string | null};

const formats = new Map<string, Intl.DateTimeFormat | null>();

/** Offset (menit) zona IANA pada saat `ms`; null bila zona tidak dikenal. */
export function zoneOffsetAt(timeZone: string, ms: number): number | null {
  let f = formats.get(timeZone);
  if (f === undefined) {
    try {
      f = new Intl.DateTimeFormat("en-US", {timeZone, timeZoneName: "longOffset"});
    } catch {
      f = null;
    }
    formats.set(timeZone, f);
  }
  if (!f || !Number.isFinite(ms)) {
    return null;
  }
  const name = f.formatToParts(ms).find((p) => p.type === "timeZoneName")?.value ?? "";
  if (name === "GMT" || name === "UTC") {
    return 0;
  }
  const m = /^(?:GMT|UTC)([+-−])(\d{1,2})(?::?(\d{2}))?$/.exec(name);
  if (!m) {
    return null;
  }
  const minutes = Number(m[2]) * 60 + Number(m[3] ?? 0);
  return m[1] === "+" ? minutes : -minutes;
}

/** Offset zona waktu lokasi (menit) pada saat `ms` (bawaan: sekarang). */
export function tzMinutes(loc: Zoned, ms: number = Date.now()): number {
  const fixed = typeof loc.offset === "number" && Number.isFinite(loc.offset) ? loc.offset : DEFAULT_OFFSET;
  return (loc.timezone ? zoneOffsetAt(loc.timezone, ms) : null) ?? fixed;
}

/** Offset zona waktu lokasi (jam, mis. 7, 0, -5, 5.5) pada saat `ms` (bawaan: sekarang). */
export function tzHours(loc: Zoned, ms?: number): number {
  return tzMinutes(loc, ms) / 60;
}

/** Epoch ms pukul 12:00 UTC tanggal Masehi (setelah pergantian DST yang biasanya dini hari). */
export function noonUtc(year: number, month: number, day: number): number {
  return Date.UTC(year, month - 1, day, 12);
}

/** Epoch ms kira-kira tanggal `day` bulan Hijriah (untuk memilih offset DST peristiwa bulan itu). */
export function hijriDayMs(year: number, month: number, day = 1): number {
  const [y, m] = normalizeHijri(year, month);
  return jdnToUtcMs(monthStart("MABIMS", y, m) + day - 1) + 12 * 3600e3;
}

/** Label zona waktu, mis. 420 → "UTC+7", -300 → "UTC−5", 330 → "UTC+5:30". */
export function zoneLabel(offset: number): string {
  const abs = Math.abs(offset);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `UTC${offset < 0 ? "−" : "+"}${h}${m ? `:${String(m).padStart(2, "0")}` : ""}`;
}
