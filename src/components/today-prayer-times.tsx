"use client";

import {useMemo} from "react";

import {KhatamStar} from "@/components/ornaments";
import {prayerSchedule} from "@/lib/prayer";
import type {PrayerKey} from "@/lib/prayer-options";
import {useSettings} from "@/lib/settings";
import {tzMinutes} from "@/lib/tz";

/** Waktu yang ditampilkan sebagai kartu (beranda & landing page). */
const TODAY_KEYS: PrayerKey[] = ["subuh", "syuruk", "duha", "zuhur", "asar", "magrib", "isya", "nisfuLail"];

/** Kartu waktu shalat hari ini untuk lokasi tersimpan + penanda waktu berikutnya. Untuk latar gelap (bg-malam). */
export function TodayPrayerTimes({nowMs, className = ""}: {nowMs: number; className?: string}) {
  const {location, prayer} = useSettings();

  const times = useMemo(() => {
    // Tanggal hari ini menurut zona waktu lokasi (bukan zona waktu browser).
    const local = new Date(nowMs + tzMinutes(location) * 60_000);
    const date = {year: local.getUTCFullYear(), month: local.getUTCMonth() + 1, day: local.getUTCDate()};
    const list = prayerSchedule(date, location, prayer).filter((v) => TODAY_KEYS.includes(v.key));
    const next = list.find((v) => v.time !== null && v.time > nowMs)?.key;
    return list.map((v) => ({key: v.key, label: v.label, time: v.hhmm, isNext: v.key === next}));
  }, [location, prayer, nowMs]);

  return (
    <ul className={"grid grid-cols-4 gap-2 xl:grid-cols-8 " + className}>
      {times.map((t) => (
        <li
          key={t.key}
          aria-current={t.isNext ? "time" : undefined}
          className={
            "flex flex-col justify-between gap-1 rounded-2xl px-2 py-2.5 ring-1 sm:px-3 " +
            (t.isNext ? "bg-kuningan/20 ring-kuningan/70" : "bg-white/5 ring-white/10")
          }
        >
          <div
            className={"flex flex-wrap items-center gap-x-1 text-xs " + (t.isNext ? "text-kuningan-muda" : "text-white/65")}
          >
            {t.label}
            {t.isNext && (
              <>
                <KhatamStar className="size-3" />
                {/* Syuruq bukan waktu shalat, melainkan batas akhir waktu Subuh. */}
                <span className="sr-only">
                  {t.key === "syuruk"
                    ? "(berikutnya: akhir waktu Subuh)"
                    : t.key === "nisfuLail"
                      ? "(berikutnya: akhir waktu Isya)"
                      : "(waktu shalat berikutnya)"}
                </span>
              </>
            )}
            {t.key === "syuruk" && <span className="sr-only text-[0.65rem] opacity-80 sm:not-sr-only">· akhir Subuh</span>}
          </div>
          <div className="text-lg font-semibold tabular-nums sm:text-2xl">{t.time}</div>
        </li>
      ))}
    </ul>
  );
}
