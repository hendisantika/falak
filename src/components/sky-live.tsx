"use client";

import {Pause, Play} from "@gravity-ui/icons";
import {useEffect, useMemo, useRef, useState} from "react";

import {Panel} from "@/components/ui";
import {dms, hms} from "@/lib/astro/time";
import {ephemeris} from "@/lib/ephemeris";
import type {Body, EphemerisRow, Observer} from "@/lib/ephemeris";
import moment from "@/lib/moment";
import {useSettings} from "@/lib/settings";
import {tzMinutes} from "@/lib/tz";

const DAY_MS = 86_400_000;
const SPEEDS = [1, 60, 600, 3600] as const;
const SPEED_LABEL: Record<(typeof SPEEDS)[number], string> = {1: "1×", 60: "1 mnt/dtk", 600: "10 mnt/dtk", 3600: "1 jam/dtk"};

const msToJd = (ms: number) => ms / DAY_MS + 2440587.5;

/** Posisi apparent toposentris (dengan refraksi) pada waktu UT `ms`. */
function position(body: Body, ms: number, o: Observer): EphemerisRow {
  return ephemeris(body, msToJd(ms), o, "UT", "a");
}

/* ------------------------------------------------------------------ */
/* Jam simulasi: waktu nyata, atau dipercepat untuk animasi.           */

type Clock = {simMs: number; speed: (typeof SPEEDS)[number]; playing: boolean; live: boolean};

function useSimClock() {
  const [clock, setClock] = useState<Clock>(() => ({simMs: Date.now(), speed: 1, playing: true, live: true}));
  const anchor = useRef({real: 0, sim: 0});

  useEffect(() => {
    if (!clock.playing) {
      return;
    }
    anchor.current = {real: Date.now(), sim: clock.simMs};
    // 1× cukup tiap detik; animasi dipercepat ~12 fps.
    const step = clock.speed === 1 ? 1000 : 80;
    const id = setInterval(() => {
      const now = Date.now();
      setClock((c) => ({...c, simMs: c.live ? now : anchor.current.sim + (now - anchor.current.real) * c.speed}));
    }, step);
    return () => clearInterval(id);
    // simMs sengaja tidak jadi dependensi: jangkar hanya diperbarui saat play/kecepatan berubah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clock.playing, clock.speed, clock.live]);

  return {
    clock,
    toggle: () => setClock((c) => ({...c, playing: !c.playing, live: false})),
    setSpeed: (speed: Clock["speed"]) => setClock((c) => ({...c, speed, playing: true, live: false})),
    seek: (simMs: number) => {
      anchor.current = {real: Date.now(), sim: simMs};
      setClock((c) => ({...c, simMs, live: false}));
    },
    now: () => setClock({simMs: Date.now(), speed: 1, playing: true, live: true}),
  };
}

/* ------------------------------------------------------------------ */
/* Diagram panorama ufuk                                               */

const W = 720;
const H = 300;
const ALT_MIN = -30;
const ALT_MAX = 90;
const x = (az: number) => (az / 360) * W;
const y = (alt: number) => ((ALT_MAX - Math.max(ALT_MIN, Math.min(ALT_MAX, alt))) / (ALT_MAX - ALT_MIN)) * H;

/** Polyline yang dipotong saat azimut melompat (melintas utara 0°/360°). */
function pathD(points: {az: number; alt: number}[]): string {
  let d = "";
  let prev: number | null = null;
  for (const p of points) {
    if (p.alt < ALT_MIN) {
      prev = null; // di luar diagram: putus garis
      continue;
    }
    const cmd = prev === null || Math.abs(p.az - prev) > 180 ? "M" : "L";
    d += `${cmd}${x(p.az).toFixed(1)},${y(p.alt).toFixed(1)}`;
    prev = p.az;
  }
  return d;
}

/** Warna langit menurut tinggi Matahari: siang, senja sipil/nautika/astronomis, malam. */
function skyColors(sunAlt: number): [string, string] {
  if (sunAlt > 6) {
    return ["#3b82c4", "#a9d3f0"];
  }
  if (sunAlt > -0.833) {
    return ["#4b6fa8", "#f2b27a"];
  }
  if (sunAlt > -6) {
    return ["#2b3f6b", "#d98a6a"];
  }
  if (sunAlt > -12) {
    return ["#172748", "#45507a"];
  }
  if (sunAlt > -18) {
    return ["#0e1a33", "#1f2b4d"];
  }
  return ["#0a1226", "#111c36"];
}

/**
 * Bentuk fase Bulan. Bagian terang digambar di sisi kanan (+x) lalu diputar `angle` derajat
 * agar menghadap Matahari di diagram, sehingga benar untuk Bulan muda maupun tua.
 */
function MoonPhase({fraction, angle, r, cx, cy}: {fraction: number; angle: number; r: number; cx: number; cy: number}) {
  const k = 2 * fraction - 1; // −1 bulan mati … 1 purnama
  const pts: string[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = -Math.PI / 2 + (i / 24) * Math.PI;
    pts.push(`${(r * Math.cos(t)).toFixed(2)},${(r * Math.sin(t)).toFixed(2)}`);
  }
  for (let i = 24; i >= 0; i--) {
    const t = -Math.PI / 2 + (i / 24) * Math.PI;
    pts.push(`${(-k * r * Math.cos(t)).toFixed(2)},${(r * Math.sin(t)).toFixed(2)}`);
  }
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${angle.toFixed(1)})`}>
      <circle fill="#3a3f4b" r={r} />
      <polygon fill="#f4efd8" points={pts.join(" ")} />
    </g>
  );
}

function SkyChart({
  sun,
  moon,
  sunPath,
  moonPath,
}: {
  sun: EphemerisRow;
  moon: EphemerisRow;
  sunPath: {az: number; alt: number}[];
  moonPath: {az: number; alt: number}[];
}) {
  // Arah Matahari dilihat dari Bulan di diagram (selisih azimut dibungkus ke ±180°).
  const dAz = ((((sun.az - moon.az) % 360) + 540) % 360) - 180;
  const angle = (Math.atan2(y(sun.alt) - y(moon.alt), (dAz / 360) * W) * 180) / Math.PI;
  const [top, bottom] = skyColors(sun.alt);
  const dirs = [
    {az: 0, label: "U"},
    {az: 45, label: "TL"},
    {az: 90, label: "T"},
    {az: 135, label: "TG"},
    {az: 180, label: "S"},
    {az: 225, label: "BD"},
    {az: 270, label: "B"},
    {az: 315, label: "BL"},
    {az: 360, label: "U"},
  ];
  return (
    <svg
      aria-label={`Diagram ufuk: Matahari azimut ${sun.az.toFixed(1)}°, tinggi ${sun.alt.toFixed(1)}°; Bulan azimut ${moon.az.toFixed(1)}°, tinggi ${moon.alt.toFixed(1)}°`}
      className="w-full rounded-xl"
      role="img"
      viewBox={`0 0 ${W} ${H + 22}`}
    >
      <defs>
        <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect fill="url(#sky)" height={y(0)} width={W} />
      <rect fill="#1c2a22" height={H - y(0)} width={W} y={y(0)} />
      {[30, 60].map((a) => (
        <g key={a}>
          <line stroke="white" strokeDasharray="2 4" strokeOpacity="0.25" x1="0" x2={W} y1={y(a)} y2={y(a)} />
          <text fill="white" fillOpacity="0.5" fontSize="10" x="4" y={y(a) - 3}>
            {a}°
          </text>
        </g>
      ))}
      {dirs.map((d) => (
        <g key={d.az + d.label}>
          <line stroke="white" strokeOpacity="0.15" x1={x(d.az)} x2={x(d.az)} y1="0" y2={H} />
          <text
            fill={d.label === "U" ? "#f87171" : "currentColor"}
            fontSize="11"
            fontWeight={d.label.length === 1 ? 700 : 400}
            textAnchor={d.az === 0 ? "start" : d.az === 360 ? "end" : "middle"}
            x={x(d.az)}
            y={H + 15}
          >
            {d.label}
          </text>
        </g>
      ))}
      <line stroke="#e6cf94" strokeWidth="1.5" x1="0" x2={W} y1={y(0)} y2={y(0)} />
      <path d={pathD(sunPath)} fill="none" stroke="#fbbf24" strokeDasharray="3 3" strokeOpacity="0.8" strokeWidth="1.5" />
      <path d={pathD(moonPath)} fill="none" stroke="#e5e7eb" strokeDasharray="3 3" strokeOpacity="0.7" strokeWidth="1.5" />
      <g opacity={sun.alt < 0 ? 0.55 : 1}>
        <circle cx={x(sun.az)} cy={y(sun.alt)} fill="#fde047" r="14" opacity="0.25" />
        <circle cx={x(sun.az)} cy={y(sun.alt)} fill="#facc15" r="9" stroke="#fff7d6" strokeWidth="1.5" />
      </g>
      <g opacity={moon.alt < 0 ? 0.55 : 1}>
        <MoonPhase angle={angle} cx={x(moon.az)} cy={y(moon.alt)} fraction={moon.fraction ?? 0} r={9} />
        <circle cx={x(moon.az)} cy={y(moon.alt)} fill="none" r="9" stroke="#ffffff" strokeOpacity="0.6" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */

function Stat({label, value}: {label: string; value: string}) {
  return (
    <div className="flex justify-between gap-3 border-b border-separator py-1 text-sm last:border-0">
      <span className="text-muted">{label}</span>
      <span className="font-mono tabular-nums">{value}</span>
    </div>
  );
}

function BodyCard({title, row, body, highlight}: {title: string; row: EphemerisRow; body: Body; highlight: boolean}) {
  return (
    <div className={"rounded-xl p-3 ring-1 " + (highlight ? "bg-kuningan/10 ring-kuningan/40" : "ring-separator")}>
      <h3 className="mb-1 flex items-center justify-between font-semibold">
        {title}
        <span className={"text-xs font-normal " + (row.alt > 0 ? "text-zamrud" : "text-muted")}>
          {row.alt > 0 ? "di atas ufuk" : "di bawah ufuk"}
        </span>
      </h3>
      <Stat label="Azimut" value={dms(row.az, 0)} />
      <Stat label="Tinggi (apparent)" value={dms(row.alt, 0)} />
      <Stat label="Asensio rekta" value={hms(row.ra / 15, 1)} />
      <Stat label="Deklinasi" value={dms(row.dec, 0)} />
      <Stat
        label="Jarak"
        value={body === "sun" ? `${row.au.toFixed(6)} AU` : `${Math.round(row.range).toLocaleString("id-ID")} km`}
      />
      {body === "moon" && (
        <>
          <Stat label="Iluminasi" value={`${((row.fraction ?? 0) * 100).toFixed(2)}%`} />
          <Stat label="Elongasi" value={dms(row.elongation ?? 0, 0)} />
        </>
      )}
      {body === "sun" && <Stat label="Perata waktu" value={hms((row.eot ?? 0) / 60, 0, true)} />}
    </div>
  );
}

/** Panel posisi Matahari & Bulan real time beserta animasi langit, untuk lokasi di Pengaturan. */
export function SkyLive({focus}: {focus: Body}) {
  const {location} = useSettings();
  const observer = useMemo<Observer>(() => ({lat: location.lat, lon: location.lon, height: location.height}), [location]);
  const offset = tzMinutes(location);
  const {clock, toggle, setSpeed, seek, now} = useSimClock();

  const sun = position("sun", clock.simMs, observer);
  const moon = position("moon", clock.simMs, observer);

  // Awal hari lokal (00:00 zona lokasi) untuk lintasan harian & slider.
  const dayStart = Math.floor((clock.simMs + offset * 60_000) / DAY_MS) * DAY_MS - offset * 60_000;
  const paths = useMemo(() => {
    const sunPath: {az: number; alt: number}[] = [];
    const moonPath: {az: number; alt: number}[] = [];
    for (let m = 0; m <= 1440; m += 10) {
      const t = dayStart + m * 60_000;
      const s = position("sun", t, observer);
      const mo = position("moon", t, observer);
      sunPath.push({az: s.az, alt: s.alt});
      moonPath.push({az: mo.az, alt: mo.alt});
    }
    return {sunPath, moonPath};
  }, [dayStart, observer]);

  const minuteOfDay = Math.floor((clock.simMs - dayStart) / 60_000);
  const localLabel = moment(clock.simMs + offset * 60_000).utc().format("dddd, D MMMM YYYY · HH:mm:ss");

  return (
    <Panel
      className="mb-4"
      title={
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">Posisi saat ini</span>
          {clock.live ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-zamrud/10 px-2 py-0.5 text-xs text-zamrud">
              <span className="size-1.5 animate-pulse rounded-full bg-zamrud" /> real time
            </span>
          ) : (
            <span className="rounded-full bg-kuningan/15 px-2 py-0.5 text-xs">simulasi</span>
          )}
        </span>
      }
    >
      <p className="mb-3 text-sm text-muted">
        {location.name || "Koordinat kustom"} · <span className="font-medium text-foreground tabular-nums">{localLabel}</span>{" "}
        (UTC{offset >= 0 ? "+" : "−"}
        {Math.abs(offset) / 60})
      </p>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid content-start gap-3">
          <SkyChart moon={moon} moonPath={paths.moonPath} sun={sun} sunPath={paths.sunPath} />
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <button
              aria-label={clock.playing ? "Jeda" : "Putar"}
              className="grid size-9 place-items-center rounded-full bg-zamrud text-white hover:bg-zamrud/90"
              type="button"
              onClick={toggle}
            >
              {clock.playing ? <Pause /> : <Play />}
            </button>
            <div aria-label="Kecepatan animasi" className="inline-flex flex-wrap rounded-full bg-default/60 p-0.5" role="radiogroup">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  aria-checked={!clock.live && clock.speed === s}
                  className={
                    "rounded-full px-3 py-1 transition-colors " +
                    (!clock.live && clock.speed === s ? "bg-zamrud text-white" : "hover:bg-default")
                  }
                  role="radio"
                  type="button"
                  onClick={() => setSpeed(s)}
                >
                  {SPEED_LABEL[s]}
                </button>
              ))}
            </div>
            <button
              className={"rounded-full px-3 py-1 ring-1 " + (clock.live ? "ring-zamrud text-zamrud" : "ring-separator hover:bg-default/60")}
              type="button"
              onClick={now}
            >
              Sekarang
            </button>
          </div>
          <label className="grid gap-1 text-xs text-muted">
            <span>Geser jam (hari ini, waktu lokal)</span>
            <input
              className="accent-zamrud"
              max={1439}
              min={0}
              type="range"
              value={minuteOfDay}
              onChange={(e) => seek(dayStart + Number(e.target.value) * 60_000)}
            />
          </label>
          <p className="text-xs text-muted">
            Panorama ufuk: sumbu mendatar azimut (U–T–S–B), sumbu tegak tinggi. Garis putus-putus = lintasan hari ini. Tinggi
            apparent toposentris (dengan refraksi), dihitung dengan persis-times.
          </p>
        </div>
        <div className="grid content-start gap-3">
          <BodyCard body="sun" highlight={focus === "sun"} row={sun} title="Matahari" />
          <BodyCard body="moon" highlight={focus === "moon"} row={moon} title="Bulan" />
        </div>
      </div>
    </Panel>
  );
}
