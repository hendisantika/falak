"use client";

import {Card} from "@heroui/react";
import {useEffect, useMemo, useState} from "react";

import {HijriyahCalendar} from "@/components/hijriyah-calendar";
import type {HijriMonth} from "@/components/hijriyah-calendar";
import {Crescent, KhatamStar, OrnamentRule} from "@/components/ornaments";
import {Criteria, Hijriah, MONTHS} from "@/lib/astro/hijriyah";
import {Globe, now} from "@/lib/astro/horison";
import {toArab} from "@/lib/astro/time";
import moment from "@/lib/moment";
import {prayerSchedule} from "@/lib/prayer";
import type {PrayerKey} from "@/lib/prayer-options";
import {useSettings} from "@/lib/settings";

/** Waktu yang ditampilkan di beranda (jadwal lengkap ada di halaman Waktu Shalat). */
const HOME_KEYS: PrayerKey[] = ["subuh", "syuruk", "zuhur", "asar", "magrib", "isya"];

const ARABIC_MONTHS = [
  "مُحَرَّم",
  "صَفَر",
  "رَبِيع الأَوَّل",
  "رَبِيع الآخِر",
  "جُمَادَى الأُولَى",
  "جُمَادَى الآخِرَة",
  "رَجَب",
  "شَعْبَان",
  "رَمَضَان",
  "شَوَّال",
  "ذُو القَعْدَة",
  "ذُو الحِجَّة",
];

type MonthInfo = {year: number; month: number; jd: number; count: number};

/** Tanggal Hijriah hari ini (tanggal sipil) menurut kriteria & lokasi pengguna. */
function useHijriToday() {
  const {location, criteria} = useSettings();
  return useMemo(() => {
    const offsetDays = (location.offset || 420) / 1440;
    const {jd} = now();
    const today = Math.floor(jd + 0.5 + offsetDays);
    let info = new Hijriah(new Criteria({...criteria})).calcMonth(Globe.fromLoc(location)) as MonthInfo;
    // info.jd = maghrib awal bulan; tanggal 1 (sipil) adalah hari setelahnya.
    let start = Math.floor(info.jd + 0.5 + offsetDays);
    if (today - start > info.count) {
      // sudah masuk bulan berikutnya
      const ny = info.month === 12 ? info.year + 1 : info.year;
      const nm = info.month === 12 ? 1 : info.month + 1;
      info = new Hijriah(new Criteria({...criteria})).calcMonth(Globe.fromLoc(location), ny, nm) as MonthInfo;
      start = Math.floor(info.jd + 0.5 + offsetDays);
    }
    const day = today - start;
    return {
      day,
      month: info.month,
      year: info.year,
      arabic: `${toArab(day)} ${ARABIC_MONTHS[info.month - 1]} ${toArab(info.year)}`,
      latin: `${day} ${MONTHS[info.month - 1].name} ${info.year} H`,
    };
  }, [location, criteria]);
}

export function HomeView() {
  const {location, prayer, criteria} = useSettings();
  const [month, setMonth] = useState<HijriMonth>({});
  const hijri = useHijriToday();

  // Waktu sekarang, diperbarui berkala agar penanda "shalat berikutnya" ikut berpindah.
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const times = useMemo(() => {
    // Tanggal hari ini menurut zona waktu lokasi (bukan zona waktu browser).
    const local = new Date(nowMs + (location.offset || 420) * 60_000);
    const date = {year: local.getUTCFullYear(), month: local.getUTCMonth() + 1, day: local.getUTCDate()};
    const list = prayerSchedule(date, location, prayer).filter((v) => HOME_KEYS.includes(v.key));
    const next = list.find((v) => v.time !== null && v.time > nowMs)?.key;
    return list.map((v) => ({
      key: v.key,
      label: v.label,
      time: v.hhmm,
      isNext: v.key === next,
    }));
  }, [location, prayer, nowMs]);

  const latLon = useMemo(() => Globe.fromLoc(location).toString(), [location]);

  return (
    <div className="grid gap-5">
      <section
        aria-label="Hari ini"
        className="relative isolate overflow-hidden rounded-3xl bg-malam px-5 py-7 text-white shadow-lg sm:px-8 sm:py-9"
      >
        <div aria-hidden className="pattern-khatam absolute inset-0 -z-10 opacity-[0.16]" />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(230,207,148,0.18),transparent_55%)]"
        />
        <Crescent className="absolute -right-5 -top-5 -z-10 size-24 text-kuningan-muda/35 sm:right-6 sm:top-4 sm:size-40 sm:text-kuningan-muda/90" />

        <p className="font-arabic text-center text-2xl leading-loose text-kuningan-muda sm:text-3xl" dir="rtl" lang="ar">
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </p>
        <OrnamentRule className="mx-auto mb-6 mt-1 max-w-xs" />

        <div className="mx-auto max-w-xl text-center">
          <p className="font-arabic text-4xl font-bold leading-snug sm:text-5xl" dir="rtl" lang="ar">
            {hijri.arabic}
          </p>
          <p className="mt-1 text-lg text-white/85">{hijri.latin}</p>
          <p className="text-sm text-white/65">{moment().format("dddd, D MMMM YYYY")}</p>
          <p className="mt-3 text-sm text-white/65">
            {location.name || "Lokasi kustom"} <span className="text-white/40">({latLon})</span>
          </p>
        </div>

        <ul className="mt-7 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {times.map((t) => (
            <li
              key={t.key}
              aria-current={t.isNext ? "time" : undefined}
              className={
                "rounded-2xl px-3 py-2.5 ring-1 " +
                (t.isNext ? "bg-kuningan/20 ring-kuningan/70" : "bg-white/5 ring-white/10")
              }
            >
              <div
                className={"flex items-center gap-1 text-xs " + (t.isNext ? "text-kuningan-muda" : "text-white/65")}
              >
                {t.label}
                {t.isNext && (
                  <>
                    <KhatamStar className="size-3" />
                    <span className="sr-only">(waktu shalat berikutnya)</span>
                  </>
                )}
              </div>
              <div className="text-2xl font-semibold tabular-nums">{t.time}</div>
            </li>
          ))}
        </ul>
      </section>

      <Card>
        <Card.Content>
          <HijriyahCalendar
            showNote
            criteria={criteria}
            loc={location}
            month={month.month}
            year={month.year}
            onNavigate={setMonth}
          />
        </Card.Content>
      </Card>
    </div>
  );
}
