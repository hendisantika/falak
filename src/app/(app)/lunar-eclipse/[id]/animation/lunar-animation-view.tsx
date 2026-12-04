"use client";

import {Pause, Play} from "@gravity-ui/icons";
import {useEffect, useMemo, useState} from "react";

import {formatJd} from "@/app/(app)/solar-eclipse/eclipse-shared";
import {Panel} from "@/components/ui";
import {ephemeris} from "@/lib/ephemeris";
import type {LunarContact, LunarEclipseGlobalResult} from "@/lib/lunar-eclipse";
import {LUNAR_CONTACTS} from "@/lib/lunar-eclipse";
import {useSettings} from "@/lib/settings";

import {LunarShell} from "../lunar-shell";
import type {LunarContext} from "../lunar-shell";
import {tzMinutes} from "@/lib/tz";

const STEPS = 600;
/** Durasi putar penuh P1 → P4 per kecepatan (detik layar). */
const SPEEDS = [{label: "Lambat", seconds: 60}, {label: "Sedang", seconds: 25}, {label: "Cepat", seconds: 10}];
const D2R = Math.PI / 180;
const MARGIN_JD = 0.25 / 24; // 15 menit sebelum P1 & sesudah P4

function contactJd(r: LunarEclipseGlobalResult, key: LunarContact): number | null {
  const v = (r as unknown as Record<string, number | null | undefined>)[key];
  return typeof v === "number" ? v : null;
}

/** Posisi Bulan relatif terhadap pusat bayangan Bumi (titik antimatahari), derajat. Timur = kiri. */
function offsetAt(jdUT: number) {
  const o = {lat: 0, lon: 0, height: 0};
  const sun = ephemeris("sun", jdUT, o, "UT", "g");
  const moon = ephemeris("moon", jdUT, o, "UT", "g");
  const ra0 = sun.ra + 180;
  const dec0 = -sun.dec;
  let dRa = moon.ra - ra0;
  dRa = ((((dRa + 180) % 360) + 360) % 360) - 180;
  return {x: -dRa * Math.cos(dec0 * D2R), y: moon.dec - dec0, sd: moon.sd};
}

function phaseLabel(d: number, sd: number, ru: number, rp: number) {
  if (d + sd <= ru) {
    return "Gerhana total";
  }
  if (d - sd < ru) {
    return "Gerhana sebagian (umbra)";
  }
  if (d - sd < rp) {
    return "Gerhana penumbra";
  }
  return "Di luar bayangan";
}

function LunarAnimation({global: r}: LunarContext) {
  const {location} = useSettings();
  const p1 = contactJd(r, "p1")!;
  // Offset pada saat gerhana (zona ber-DST bisa berbeda dengan hari ini).
  const offset = tzMinutes(location, (p1 - 2440587.5) * 86400e3);
  const p4 = contactJd(r, "p4")!;
  const start = p1 - MARGIN_JD;
  const end = p4 + MARGIN_JD;
  const ru = r.radiusUmbral ?? 0;
  const rp = r.radiusPenumbral ?? 0;

  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    if (!playing) {
      return;
    }
    const interval = (SPEEDS[speed].seconds * 1000) / STEPS;
    const id = setInterval(() => setStep((s) => (s >= STEPS ? s : s + 1)), Math.max(16, interval));
    return () => clearInterval(id);
  }, [playing, speed]);
  if (playing && step >= STEPS) {
    setPlaying(false);
  }

  const jd = start + ((end - start) * step) / STEPS;
  const pos = offsetAt(jd);
  const path = useMemo(() => Array.from({length: 61}, (_, i) => offsetAt(start + ((end - start) * i) / 60)), [start, end]);
  const contacts = useMemo(
    () => LUNAR_CONTACTS.flatMap((c) => {
      const t = contactJd(r, c.key);
      return t === null ? [] : [{...c, jd: t, pos: offsetAt(t)}];
    }),
    [r],
  );

  // Skala: penumbra + lintasan Bulan muat dalam diagram.
  const extent = Math.max(rp + 2 * pos.sd, ...path.map((p) => Math.hypot(p.x, p.y) + p.sd)) * 1.08;
  const S = 200 / extent; // px per derajat (viewBox ±200)
  const d = Math.hypot(pos.x, pos.y);
  const phase = phaseLabel(d, pos.sd, ru, rp);
  const depth = Math.max(0, Math.min(1, (ru - (d - pos.sd)) / (2 * pos.sd)));

  const topo = ephemeris("moon", jd, {lat: location.lat, lon: location.lon, height: location.height}, "UT", "a");
  const ut = formatJd(jd);
  const lt = formatJd(jd, offset);

  return (
    <Panel title="Animasi Gerhana Bulan">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid content-start gap-3">
          <svg aria-label={`Bulan ${phase.toLowerCase()} pada ${ut.time} UT`} className="w-full rounded-xl bg-[#070b18]" role="img" viewBox="-200 -200 400 400">
            <defs>
              <clipPath id="moon-clip">
                <circle cx={pos.x * S} cy={-pos.y * S} r={pos.sd * S} />
              </clipPath>
              <radialGradient id="umbra-fill">
                <stop offset="0" stopColor="#5b1a0c" />
                <stop offset="1" stopColor="#8a2c12" />
              </radialGradient>
            </defs>
            {/* Bayangan Bumi */}
            <circle fill="#ffffff" fillOpacity="0.06" r={rp * S} stroke="#94a3b8" strokeDasharray="4 4" strokeOpacity="0.6" />
            <circle fill="#7f1d1d" fillOpacity="0.25" r={ru * S} stroke="#f87171" strokeOpacity="0.7" />
            <line stroke="#ffffff" strokeOpacity="0.15" x1="-200" x2="200" y1="0" y2="0" />
            <line stroke="#ffffff" strokeOpacity="0.15" x1="0" x2="0" y1="-200" y2="200" />
            {/* Lintasan */}
            <polyline
              fill="none"
              points={path.map((p) => `${(p.x * S).toFixed(1)},${(-p.y * S).toFixed(1)}`).join(" ")}
              stroke="#e5e7eb"
              strokeDasharray="3 4"
              strokeOpacity="0.5"
            />
            {contacts.map((c) => (
              <g key={c.key}>
                <circle cx={c.pos.x * S} cy={-c.pos.y * S} fill="#e5e7eb" fillOpacity="0.7" r="2.5" />
                <text fill="#e5e7eb" fillOpacity="0.7" fontSize="9" textAnchor="middle" x={c.pos.x * S} y={-c.pos.y * S - 6}>
                  {c.key.toUpperCase()}
                </text>
              </g>
            ))}
            {/* Bulan: terang, lalu digelapkan oleh penumbra & umbra (dipotong sebatas piringan Bulan) */}
            <circle cx={pos.x * S} cy={-pos.y * S} fill="#e8e4d4" r={pos.sd * S} />
            <g clipPath="url(#moon-clip)">
              <circle fill="#000000" fillOpacity="0.28" r={rp * S} />
              <circle fill="url(#umbra-fill)" fillOpacity={0.75 + 0.2 * depth} r={ru * S} />
            </g>
            <text fill="#94a3b8" fontSize="10" x="-194" y="-186">
              U ↑ · T ←
            </text>
          </svg>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <button
              aria-label={playing ? "Jeda" : "Putar"}
              className="grid size-9 place-items-center rounded-full bg-zamrud text-white hover:bg-zamrud/90"
              type="button"
              onClick={() => {
                if (!playing && step >= STEPS) {
                  setStep(0);
                }
                setPlaying(!playing);
              }}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <div aria-label="Kecepatan" className="inline-flex rounded-full bg-default/60 p-0.5" role="radiogroup">
              {SPEEDS.map((s, i) => (
                <button
                  key={s.label}
                  aria-checked={speed === i}
                  className={"rounded-full px-3 py-1 " + (speed === i ? "bg-zamrud text-white" : "hover:bg-default")}
                  role="radio"
                  type="button"
                  onClick={() => setSpeed(i)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <input
            aria-label="Waktu"
            className="w-full accent-zamrud"
            max={STEPS}
            min={0}
            type="range"
            value={step}
            onChange={(e) => setStep(Number(e.target.value))}
          />
        </div>

        <div className="grid content-start gap-2 text-sm">
          <p className="rounded-xl bg-kuningan/10 p-3 text-center font-semibold ring-1 ring-kuningan/30">{phase}</p>
          <Row label="Waktu UT" value={`${ut.time.slice(0, 8)}`} />
          <Row label={`Waktu lokal (UTC${offset >= 0 ? "+" : "−"}${Math.abs(offset) / 60})`} value={lt.time.slice(0, 8)} />
          <Row label="Tanggal lokal" value={lt.date} />
          <Row label="Jarak ke pusat bayangan" value={`${(d * 60).toFixed(1)}′`} />
          <Row label={`Tinggi Bulan di ${location.name?.split(",")[0] || "lokasi Anda"}`} value={`${topo.alt.toFixed(1)}°`} />
          {topo.alt < 0 && <p className="text-xs text-red-600">Bulan di bawah ufuk lokasi Anda pada saat ini.</p>}
          <p className="mt-1 text-xs text-muted">
            Tampilan geosentris seperti melihat ke langit: utara di atas, timur di kiri. Lingkaran merah = umbra, putus-putus =
            penumbra (radius dari LunarEclipseService).
          </p>
        </div>
      </div>
    </Panel>
  );
}

function Row({label, value}: {label: string; value: string}) {
  return (
    <div className="flex justify-between gap-3 border-b border-separator py-1 last:border-0">
      <span className="text-muted">{label}</span>
      <span className="font-mono tabular-nums">{value}</span>
    </div>
  );
}

export function LunarAnimationView() {
  return <LunarShell tab="animation">{(ctx) => <LunarAnimation {...ctx} />}</LunarShell>;
}
