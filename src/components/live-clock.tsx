"use client";

import {useEffect, useState} from "react";

const pad = (n: number) => String(n).padStart(2, "0");

/** Singkatan zona waktu Indonesia; selain itu "UTC±h[:mm]". */
const INDONESIA: Record<string, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Pontianak": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

export function zoneLabel(timezone: string, offset: number): string {
  if (INDONESIA[timezone]) {
    return INDONESIA[timezone];
  }
  const sign = offset < 0 ? "−" : "+";
  const abs = Math.abs(offset);
  return `UTC${sign}${Math.floor(abs / 60)}${abs % 60 ? `:${pad(abs % 60)}` : ""}`;
}

/**
 * Jam berjalan (HH:MM:SS) menurut offset zona waktu lokasi, bukan zona waktu browser.
 * Komponen terpisah agar hanya jam ini yang dirender ulang tiap detik.
 */
export function LiveClock({offset, timezone, className = ""}: {offset: number; timezone: string; className?: string}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    // Selaraskan ke awal detik berikutnya, lalu tiap 1 detik.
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

  const local = new Date(now + offset * 60_000);
  const hm = `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`;
  const label = zoneLabel(timezone, offset);

  return (
    <time aria-label={`Jam sekarang ${hm} ${label}`} className={className} dateTime={new Date(now).toISOString()}>
      <span className="tabular-nums">
        {hm}
        <span className="text-white/60">:{pad(local.getUTCSeconds())}</span>
      </span>{" "}
      <span className="align-middle text-sm font-medium tracking-wide text-kuningan-muda">{label}</span>
    </time>
  );
}
