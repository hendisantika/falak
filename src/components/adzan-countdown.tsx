"use client";

import {useEffect, useMemo, useState} from "react";

import {adzanTimes, formatCountdown} from "@/lib/next-adzan";
import {useSettings} from "@/lib/settings";
import {tzMinutes} from "@/lib/tz";

/** Lama tulisan "Waktu X telah tiba" setelah adzan. */
const ARRIVED_MS = 60_000;

/** Hitung mundur menuju adzan berikutnya (lima waktu), diperbarui tiap detik. Untuk latar gelap. */
export function AdzanCountdown({className = ""}: {className?: string}) {
  const {location, prayer} = useSettings();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    // Selaras dengan LiveClock: awal detik berikutnya, lalu tiap 1 detik.
    let interval: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      setNow(Date.now());
      interval = setInterval(() => setNow(Date.now()), 1000);
    }, 1000 - (Date.now() % 1000));
    return () => {
      clearTimeout(start);
      clearInterval(interval);
    };
  }, []);

  // Hitung ulang jadwal hanya saat hari (zona waktu lokasi) berganti.
  const day = Math.floor((now + tzMinutes(location) * 60_000) / 86_400_000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const times = useMemo(() => adzanTimes(now, location, prayer), [day, location, prayer]);

  const arrived = times.find((t) => t.time <= now && now - t.time < ARRIVED_MS);
  const next = times.find((t) => t.time > now);
  if (!arrived && !next) {
    return null;
  }

  return (
    <p className={"text-sm text-white/75 " + className}>
      {arrived ? (
        <span className="font-semibold text-kuningan-muda">Waktu {arrived.label} telah tiba</span>
      ) : (
        <>
          Menuju adzan <span className="font-semibold text-white">{next!.label}</span>{" "}
          {/* role="timer" tidak diumumkan tiap detik oleh pembaca layar. */}
          <span className="font-semibold tabular-nums text-kuningan-muda" role="timer">
            {formatCountdown(next!.time - now)}
          </span>
        </>
      )}
    </p>
  );
}
