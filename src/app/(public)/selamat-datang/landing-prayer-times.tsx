"use client";

import {useEffect, useState} from "react";

import {AdzanCountdown} from "@/components/adzan-countdown";
import {BrowserOnly} from "@/components/browser-only";
import {TodayPrayerTimes} from "@/components/today-prayer-times";
import moment from "@/lib/moment";
import {useSettings} from "@/lib/settings";
import {tzMinutes} from "@/lib/tz";

function Schedule() {
  const {location} = useSettings();
  // Diperbarui berkala agar penanda "waktu berikutnya" ikut berpindah.
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <>
      <p className="mb-1 text-sm text-white/65">
        {moment.utc(nowMs + tzMinutes(location) * 60_000).format("dddd, D MMMM YYYY")} · {location.name || "Lokasi kustom"}
      </p>
      <AdzanCountdown className="mb-3 text-base" />
      <TodayPrayerTimes nowMs={nowMs} />
    </>
  );
}

/** Jadwal shalat hari ini di landing page (lokasi tersimpan atau bawaan). */
export function LandingPrayerTimes() {
  return (
    <section aria-labelledby="waktu-hari-ini" className="mx-auto max-w-6xl px-4 pb-14 md:px-6">
      <h2 className="text-lg font-semibold text-kuningan-muda" id="waktu-hari-ini">
        Waktu shalat hari ini
      </h2>
      {/* Tinggi cadangan agar tata letak tidak meloncat sebelum setting terbaca. */}
      <BrowserOnly fallback={<div className="h-48 xl:h-24" />}>
        <Schedule />
      </BrowserOnly>
    </section>
  );
}
