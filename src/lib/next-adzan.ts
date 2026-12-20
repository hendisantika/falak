/** Adzan berikutnya (lima waktu) untuk hitung mundur di beranda. */
import {prayerSchedule} from "@/lib/prayer";
import type {PrayerKey} from "@/lib/prayer-options";
import type {LocationSetting, PrayerSetting} from "@/lib/settings";
import {tzMinutes} from "@/lib/tz";

export const ADZAN_KEYS: PrayerKey[] = ["subuh", "zuhur", "asar", "magrib", "isya"];

export type AdzanTime = {key: PrayerKey; label: string; time: number};

/** Waktu adzan hari ini & besok (menurut zona waktu lokasi), urut naik. */
export function adzanTimes(nowMs: number, location: LocationSetting, prayer: PrayerSetting): AdzanTime[] {
  const offset = tzMinutes(location);
  const out: AdzanTime[] = [];
  for (const plusDays of [0, 1]) {
    const local = new Date(nowMs + offset * 60_000 + plusDays * 86_400_000);
    const date = {year: local.getUTCFullYear(), month: local.getUTCMonth() + 1, day: local.getUTCDate()};
    for (const row of prayerSchedule(date, location, prayer)) {
      if (ADZAN_KEYS.includes(row.key) && row.time !== null) {
        out.push({key: row.key, label: row.label, time: row.time});
      }
    }
  }
  return out.sort((a, b) => a.time - b.time);
}

/** "HH:MM:SS" dari selisih milidetik (dibulatkan ke atas per detik). */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}
