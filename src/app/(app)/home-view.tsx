"use client";

import {Card} from "@heroui/react";
import {useEffect, useMemo, useState} from "react";

import {CriteriaSelect} from "@/components/criteria-select";
import {HijriyahCalendar} from "@/components/hijriyah-calendar";
import type {HijriMonth} from "@/components/hijriyah-calendar";
import {LiveClock} from "@/components/live-clock";
import {Crescent, KhatamStar, OrnamentRule} from "@/components/ornaments";
import {Globe} from "@/lib/astro/horison";
import {toArab} from "@/lib/astro/time";
import {criteriaLabel, hijriFromJdn, HIJRI_MONTHS, HIJRI_MONTHS_ARABIC, jdnToUtcMs, todayJdn} from "@/lib/hijri";
import {nextHolidays} from "@/lib/important-dates";
import moment from "@/lib/moment";
import {prayerSchedule} from "@/lib/prayer";
import type {PrayerKey} from "@/lib/prayer-options";
import {useSettings} from "@/lib/settings";
import {tzMinutes} from "@/lib/tz";

/** Waktu yang ditampilkan di beranda (jadwal lengkap ada di halaman Waktu Shalat). */
const HOME_KEYS: PrayerKey[] = ["subuh", "syuruk", "duha", "zuhur", "asar", "magrib", "isya", "nisfuLail"];

/** Tanggal Hijriah hari ini (tanggal sipil lokasi) menurut kriteria kalender pengguna. */
function useHijriToday(nowMs: number) {
  const {location, criteria} = useSettings();
  const offset = tzMinutes(location);
  const jdn = todayJdn(offset, nowMs);
  return useMemo(() => {
    const {year, month, day} = hijriFromJdn(criteria, jdn);
    return {
      arabic: `${toArab(day)} ${HIJRI_MONTHS_ARABIC[month - 1]} ${toArab(year)}`,
      latin: `${day} ${HIJRI_MONTHS[month - 1]} ${year} H · ${criteriaLabel(criteria)}`,
    };
  }, [criteria, jdn]);
}

/** Awal Ramadan, Idul Fitri, dan Idul Adha berikutnya + hitung mundur (hari). */
function NextHolidays({nowMs}: {nowMs: number}) {
  const {location, criteria} = useSettings();
  const today = todayJdn(tzMinutes(location), nowMs);
  const list = useMemo(() => nextHolidays(criteria, today), [criteria, today]);

  return (
    <Card aria-labelledby="hari-raya">
      <Card.Content>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-semibold" id="hari-raya">
            Hari Raya Berikutnya
          </h2>
          <CriteriaSelect />
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          {list.map((h) => {
            const days = h.jdn - today;
            return (
              <li key={h.key} className="rounded-2xl bg-default/50 px-4 py-3">
                <div className="text-sm text-muted">{h.title}</div>
                <div className="text-2xl font-semibold tabular-nums">
                  {days === 0 ? "Hari ini" : days === 1 ? "Besok" : `${days} hari lagi`}
                </div>
                <div className="text-sm">{moment(jdnToUtcMs(h.jdn)).utc().format("dddd, D MMMM YYYY")}</div>
                <div className="text-xs text-muted">{h.hijri}</div>
              </li>
            );
          })}
        </ul>
      </Card.Content>
    </Card>
  );
}

export function HomeView() {
  const {location, prayer, criteria} = useSettings();
  const [month, setMonth] = useState<HijriMonth>({});

  // Waktu sekarang, diperbarui berkala agar penanda "shalat berikutnya" ikut berpindah.
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const hijri = useHijriToday(nowMs);

  const times = useMemo(() => {
    // Tanggal hari ini menurut zona waktu lokasi (bukan zona waktu browser).
    const local = new Date(nowMs + tzMinutes(location) * 60_000);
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

        <p className="text-center leading-tight text-kuningan-muda">
          <span className="block text-2xl font-bold tracking-wide sm:text-3xl">PERSIS Times</span>
          <span className="block text-sm font-semibold uppercase tracking-[0.25em] text-kuningan-muda/80">DHR PERSIS</span>
        </p>
        <OrnamentRule className="mx-auto mb-6 mt-1 max-w-xs" />

        <div className="mx-auto max-w-xl text-center">
          <p className="font-arabic text-4xl font-bold leading-snug sm:text-5xl" dir="rtl" lang="ar">
            {hijri.arabic}
          </p>
          <p className="mt-1 text-lg text-white/85">{hijri.latin}</p>
          <p className="text-sm text-white/65">{moment.utc(nowMs + tzMinutes(location) * 60_000).format("dddd, D MMMM YYYY")}</p>
          <LiveClock className="mt-3 block text-4xl font-semibold sm:text-5xl" offset={tzMinutes(location)} timezone={location.timezone} />
          <p className="mt-3 text-sm text-white/65">
            {location.name || "Lokasi kustom"} <span className="text-white/40">({latLon})</span>
          </p>
        </div>

        <ul className="mt-7 grid grid-cols-4 gap-2 xl:grid-cols-8">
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
      </section>

      <NextHolidays nowMs={nowMs} />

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
