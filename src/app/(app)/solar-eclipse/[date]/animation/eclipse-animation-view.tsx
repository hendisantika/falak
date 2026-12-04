"use client";

import {Pause, Play} from "@gravity-ui/icons";
import Link from "next/link";
import {useEffect, useMemo, useState} from "react";

import {Panel} from "@/components/ui";
import {localEclipse} from "@/lib/eclipse";
import type {SolarEclipseLocalResult} from "@/lib/eclipse";
import {ephemeris} from "@/lib/ephemeris";
import type {Observer as EphObserver} from "@/lib/ephemeris";
import {useSettings} from "@/lib/settings";

import {formatJd} from "../../eclipse-shared";
import {EclipseShell} from "../eclipse-shell";
import type {EclipseContext} from "../eclipse-shell";
import {hijriDayMs, tzMinutes} from "@/lib/tz";

const STEPS = 600;
const SPEEDS = [{label: "Lambat", seconds: 60}, {label: "Sedang", seconds: 25}, {label: "Cepat", seconds: 10}];
const MARGIN_JD = 0.25 / 24;
const D2R = Math.PI / 180;
const EARTH_RADIUS_KM = 6378.14;
/** Setengah lebar tampilan (derajat). */
const VIEW = 1.25;

type Key = "u1" | "u2" | "mx" | "u3" | "u4";
const LOCAL_CONTACTS: {key: Key; label: string}[] = [
  {key: "u1", label: "Kontak pertama (U1)"},
  {key: "u2", label: "Total/cincin mulai (U2)"},
  {key: "mx", label: "Puncak"},
  {key: "u3", label: "Total/cincin akhir (U3)"},
  {key: "u4", label: "Kontak terakhir (U4)"},
];

function localJd(r: SolarEclipseLocalResult, key: Key): number | null {
  const v = (r as unknown as Record<string, number | null | undefined>)[`${key}UT`];
  return typeof v === "number" ? v : null;
}

/** Luas irisan dua lingkaran (radius a, b, jarak pusat d) dibagi luas lingkaran a. */
function obscuration(a: number, b: number, d: number): number {
  if (d >= a + b) {
    return 0;
  }
  if (d <= Math.abs(b - a)) {
    return b >= a ? 1 : (b * b) / (a * a);
  }
  const p = Math.acos((d * d + a * a - b * b) / (2 * d * a));
  const q = Math.acos((d * d + b * b - a * a) / (2 * d * b));
  const area = a * a * p + b * b * q - 0.5 * Math.sqrt((-d + a + b) * (d + a - b) * (d - a + b) * (d + a + b));
  return area / (Math.PI * a * a);
}

/** Bulan relatif terhadap Matahari seperti dilihat pengamat (derajat): x ke kanan (azimut naik), y ke atas (zenit). */
function sceneAt(jdUT: number, o: EphObserver) {
  const sun = ephemeris("sun", jdUT, o, "UT", "t");
  const moon = ephemeris("moon", jdUT, o, "UT", "t");
  const sunApp = ephemeris("sun", jdUT, o, "UT", "a");
  let dAz = moon.az - sun.az;
  dAz = ((((dAz + 180) % 360) + 360) % 360) - 180;
  const x = dAz * Math.cos(sun.alt * D2R);
  const y = moon.alt - sun.alt;
  // Semidiameter toposentris Bulan sedikit lebih besar saat tinggi.
  const moonSd = moon.sd * (1 + (Math.sin(Math.max(0, moon.alt) * D2R) * EARTH_RADIUS_KM) / moon.range);
  return {x, y, sunSd: sun.sd, moonSd, sunAlt: sunApp.alt, sunAz: sun.az};
}

function EclipseAnimation({year, month, id}: EclipseContext) {
  const {location} = useSettings();
  // Offset pada tanggal peristiwa (zona ber-DST bisa berbeda dengan hari ini).
  const offset = tzMinutes(location, hijriDayMs(year, month, 1));
  const obs = useMemo(() => ({lat: location.lat, lon: location.lon, height: location.height}), [location]);
  const r = useMemo(() => localEclipse(year, month, {...obs, offset}), [year, month, obs, offset]);

  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    if (!playing) {
      return;
    }
    const id = setInterval(() => setStep((s) => (s >= STEPS ? s : s + 1)), Math.max(16, (SPEEDS[speed].seconds * 1000) / STEPS));
    return () => clearInterval(id);
  }, [playing, speed]);
  if (playing && step >= STEPS) {
    setPlaying(false);
  }

  const u1 = r ? localJd(r, "u1") : null;
  const u4 = r ? localJd(r, "u4") : null;
  if (!r || u1 === null || u4 === null) {
    return (
      <Panel title="Animasi Gerhana Matahari Lokal">
        <p className="text-sm text-muted">
          Gerhana ini tidak terlihat dari {location.name || "lokasi Anda"}. Ganti lokasi di Pengaturan, atau lihat{" "}
          <Link className="text-link underline" href={`/solar-eclipse/${id}/map`}>
            animasi global di tab Peta
          </Link>
          .
        </p>
      </Panel>
    );
  }

  const start = u1 - MARGIN_JD;
  const end = u4 + MARGIN_JD;
  const jd = start + ((end - start) * step) / STEPS;
  const s = sceneAt(jd, obs);
  const d = Math.hypot(s.x, s.y);
  const obsc = obscuration(s.sunSd, s.moonSd, d);
  const mag = Math.max(0, (s.sunSd + s.moonSd - d) / (2 * s.sunSd));
  const total = d + s.sunSd <= s.moonSd;
  const annular = d + s.moonSd <= s.sunSd;
  const phase = obsc <= 0 ? "Belum/sudah tidak gerhana" : total ? "Gerhana total" : annular ? "Gerhana cincin" : "Gerhana sebagian";

  const K = 200 / VIEW; // px per derajat
  // Langit menggelap mengikuti obskurasi (dan tinggi Matahari).
  const light = Math.max(0.04, (1 - obsc) ** 1.5) * (s.sunAlt > 0 ? 1 : 0.35);
  const sky = `rgb(${Math.round(20 + 90 * light)}, ${Math.round(30 + 140 * light)}, ${Math.round(60 + 170 * light)})`;
  const horizonY = s.sunAlt * K; // ufuk berada sejauh tinggi Matahari di bawah pusat

  const lt = formatJd(jd, offset);

  return (
    <Panel title={`Animasi Gerhana Matahari di ${location.name?.split(",")[0] || "lokasi Anda"}`}>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid content-start gap-3">
          <svg aria-label={`${phase}, obskurasi ${(obsc * 100).toFixed(1)}% pukul ${lt.time.slice(0, 8)}`} className="w-full rounded-xl" role="img" viewBox="-200 -200 400 400">
            <defs>
              <radialGradient id="corona">
                <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.9" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="glow">
                <stop offset="0.3" stopColor="#fff7c2" stopOpacity="0.8" />
                <stop offset="1" stopColor="#fff7c2" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect fill={sky} height="400" width="400" x="-200" y="-200" />
            {total ? (
              <circle fill="url(#corona)" r={s.sunSd * K * 2.6} />
            ) : (
              <circle fill="url(#glow)" opacity={1 - obsc} r={s.sunSd * K * 2.2} />
            )}
            <circle fill="#fde68a" r={s.sunSd * K} stroke="#fbbf24" strokeWidth="1.5" />
            <circle cx={s.x * K} cy={-s.y * K} fill="#111318" r={s.moonSd * K} />
            {horizonY < 200 && (
              <g>
                <rect fill="#1c2a22" height={200 - horizonY} width="400" x="-200" y={horizonY} />
                <line stroke="#e6cf94" strokeWidth="1.5" x1="-200" x2="200" y1={horizonY} y2={horizonY} />
                <text fill="#e6cf94" fontSize="10" x="-194" y={horizonY - 4}>
                  ufuk
                </text>
              </g>
            )}
            <text fill="#ffffff" fillOpacity="0.6" fontSize="10" x="-194" y="-186">
              Zenit ↑ · azimut naik →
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
              {SPEEDS.map((sp, i) => (
                <button
                  key={sp.label}
                  aria-checked={speed === i}
                  className={"rounded-full px-3 py-1 " + (speed === i ? "bg-zamrud text-white" : "hover:bg-default")}
                  role="radio"
                  type="button"
                  onClick={() => setSpeed(i)}
                >
                  {sp.label}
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
          <p className="text-xs text-red-600">
            Jangan menatap Matahari langsung, termasuk saat gerhana sebagian. Gunakan kacamata/filter gerhana yang aman.
          </p>
        </div>

        <div className="grid content-start gap-2 text-sm">
          <p className="rounded-xl bg-kuningan/10 p-3 text-center font-semibold ring-1 ring-kuningan/30">{phase}</p>
          <Row label={`Waktu lokal (UTC${offset >= 0 ? "+" : "−"}${Math.abs(offset) / 60})`} value={lt.time.slice(0, 8)} />
          <Row label="Magnitudo" value={mag.toFixed(4)} />
          <Row label="Obskurasi" value={`${(obsc * 100).toFixed(2)}%`} />
          <Row label="Tinggi Matahari" value={`${s.sunAlt.toFixed(2)}°`} />
          <Row label="Azimut Matahari" value={`${s.sunAz.toFixed(2)}°`} />
          {s.sunAlt < 0 && <p className="text-xs text-red-600">Matahari di bawah ufuk pada saat ini.</p>}
          <h3 className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted">Kontak lokal</h3>
          {LOCAL_CONTACTS.map((c) => {
            const t = localJd(r, c.key);
            return t === null ? null : (
              <button
                key={c.key}
                className="flex justify-between gap-3 rounded-lg px-2 py-1 text-left hover:bg-default/50"
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStep(Math.round(((t - start) / (end - start)) * STEPS));
                }}
              >
                <span className="text-muted">{c.label}</span>
                <span className="font-mono tabular-nums">{formatJd(t, offset).time.slice(0, 8)}</span>
              </button>
            );
          })}
          <p className="mt-1 text-xs text-muted">
            Posisi toposentris dari persis-times; waktu kontak dari SolarEclipseService (lokal). Klik kontak untuk melompat.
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

export function EclipseAnimationView() {
  return <EclipseShell tab="animation">{(ctx) => <EclipseAnimation {...ctx} />}</EclipseShell>;
}
