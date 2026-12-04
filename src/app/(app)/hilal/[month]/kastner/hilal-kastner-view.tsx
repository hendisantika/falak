"use client";

import {ArrowDownToLine} from "@gravity-ui/icons";
import {Button, Disclosure} from "@heroui/react";
import {useMemo, useRef, useState} from "react";
import type {Ref} from "react";

import {Rows} from "@/app/(app)/solar-eclipse/[date]/eclipse-info-view";
import {downloadBlob, DownloadButtons, NumberField, Panel} from "@/components/ui";
import {daySlug, fileName, placeSlug} from "@/lib/export";
import {addMinutes, computeKastner, DEFAULT_OPTICS, KASTNER_AMBANG_DM, KASTNER_K, KASTNER_MODES, KastnerMode} from "@/lib/kastner";
import type {KastnerResult, Optics} from "@/lib/kastner";
import {useSettings} from "@/lib/settings";
import {svgToPng} from "@/lib/svg-png";

import {DaySwitch, HilalMonthShell} from "../hilal-month-shell";
import type {HilalMonthContext} from "../hilal-month-shell";
import {tzHours} from "@/lib/tz";

const OPTIC_FIELDS: {key: keyof Optics; label: string}[] = [
  {key: "n", label: "n (Σ permukaan)"},
  {key: "t", label: "t (transmisi)"},
  {key: "dsD", label: "Ds/D"},
  {key: "usia", label: "Usia pengamat"},
  {key: "d", label: "Diameter objektif (mm)"},
  {key: "m", label: "Pembesaran (M)"},
];

const TWILIGHT = [
  {key: "twSipil", label: "Senja Sipil (−6°)", color: "#f59e0b"},
  {key: "twNaut", label: "Senja Nautika (−12°)", color: "#3b82f6"},
  {key: "twAstro", label: "Senja Astronomis (−18°)", color: "#a855f7"},
] as const;

function OpticsFields({value, onChange, withSeeing}: {value: Optics; onChange: (o: Optics) => void; withSeeing: boolean}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
      {[...OPTIC_FIELDS, ...(withSeeing ? [{key: "thetaS" as const, label: "θs (detik busur)"}] : [])].map((f) => (
        <NumberField key={f.key} label={f.label} value={value[f.key]} onChange={(v) => onChange({...value, [f.key]: v})} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Grafik */

const W = 960;
const H = 520;
const PAD = {l: 52, r: 16, t: 16, b: 44};

function Chart({r, yMin, yMax, yStep, svgRef}: {r: KastnerResult; yMin: number; yMax: number; yStep: number; svgRef: Ref<SVGSVGElement>}) {
  const last = r.menit[r.menit.length - 1] ?? 0;
  const xMax = Math.max(5, Math.ceil(last / 5) * 5);
  const sx = (x: number) => PAD.l + (x / xMax) * (W - PAD.l - PAD.r);
  // Nilai sangat ekstrem dibatasi agar path tetap wajar; sisanya dipotong clipPath.
  const sy = (y: number) => PAD.t + ((yMax - Math.min(yMax + 1000, Math.max(yMin - 1000, y))) / (yMax - yMin)) * (H - PAD.t - PAD.b);
  const yTicks: number[] = [];
  for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
    yTicks.push(y);
  }
  const xTicks = Array.from({length: xMax / 5 + 1}, (_, i) => i * 5);
  const civil = r.twSipil >= 0 ? r.twSipil : null;

  return (
    <svg ref={svgRef} className="h-auto w-full" role="img" viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
      <title>Kurva Visibilitas Hilal Kastner</title>
      <defs>
        <clipPath id="ks-clip">
          <rect height={H - PAD.t - PAD.b} width={W - PAD.l - PAD.r} x={PAD.l} y={PAD.t} />
        </clipPath>
      </defs>
      <rect fill="#ffffff" height={H} width={W} />
      <rect fill="#dbe8f5" height={H - PAD.t - PAD.b} width={W - PAD.l - PAD.r} x={PAD.l} y={PAD.t} />
      {civil !== null && civil < xMax && (
        <rect fill="#c4d8ee" height={H - PAD.t - PAD.b} width={sx(xMax) - sx(civil)} x={sx(civil)} y={PAD.t} />
      )}
      {yTicks.map((y) => (
        <g key={`y${y}`}>
          <line stroke={y === 0 ? "#475569" : "#94a3b8"} strokeOpacity={y === 0 ? 0.8 : 0.35} x1={PAD.l} x2={W - PAD.r} y1={sy(y)} y2={sy(y)} />
          <text fill="#334155" fontSize="11" textAnchor="end" x={PAD.l - 6} y={sy(y) + 4}>
            {y}
          </text>
        </g>
      ))}
      {xTicks.map((x) => (
        <g key={`x${x}`}>
          <line stroke="#94a3b8" strokeOpacity="0.35" x1={sx(x)} x2={sx(x)} y1={PAD.t} y2={H - PAD.b} />
          <text fill="#334155" fontSize="11" textAnchor="middle" x={sx(x)} y={H - PAD.b + 15}>
            {x}
          </text>
        </g>
      ))}
      <line stroke="#16a34a" strokeDasharray="2 3" x1={PAD.l} x2={W - PAD.r} y1={sy(KASTNER_AMBANG_DM)} y2={sy(KASTNER_AMBANG_DM)} />
      {TWILIGHT.map((t) => {
        const m = r[t.key];
        return m >= 0 && m <= xMax ? (
          <line key={t.key} stroke={t.color} strokeDasharray="6 4" strokeWidth="1.4" x1={sx(m)} x2={sx(m)} y1={PAD.t} y2={H - PAD.b} />
        ) : null;
      })}
      <g clipPath="url(#ks-clip)">
        {KASTNER_K.map((k, i) => {
          const pts = r.menit.map((m, j) => `${j ? "L" : "M"}${sx(m).toFixed(1)},${sy(r.dm[i]![j]!).toFixed(1)}`).join("");
          return <path key={k.k} d={pts} fill="none" stroke={k.color} strokeWidth="2" />;
        })}
      </g>
      <rect fill="none" height={H - PAD.t - PAD.b} stroke="#64748b" width={W - PAD.l - PAD.r} x={PAD.l} y={PAD.t} />
      <text fill="#0f172a" fontSize="12" fontWeight="600" textAnchor="middle" x={(PAD.l + W - PAD.r) / 2} y={H - 8}>
        Menit (setelah terbenam Matahari)
      </text>
      <text fill="#0f172a" fontSize="12" fontWeight="600" textAnchor="middle" transform={`translate(14 ${(PAD.t + H - PAD.b) / 2}) rotate(-90)`}>
        Visibilitas (Dm)
      </text>
    </svg>
  );
}

/* ------------------------------------------------------------------ View */

function KastnerContent({year, month, monthName}: HilalMonthContext) {
  const {location} = useSettings();
  const [mode, setMode] = useState<KastnerMode>(KastnerMode.kasatMata);
  const [day, setDay] = useState(0);
  const [minutes, setMinutes] = useState(60);
  const [yMax, setYMax] = useState(20);
  const [yMin, setYMin] = useState(-35);
  const [yStep, setYStep] = useState(5);
  const [sky, setSky] = useState<Optics>(DEFAULT_OPTICS);
  const [hilal, setHilal] = useState<Optics>(DEFAULT_OPTICS);
  const svgRef = useRef<SVGSVGElement>(null);

  const place = location.name || `${location.lat.toFixed(4)}, ${location.lon.toFixed(4)}`;
  const {result: r, error} = useMemo(
    () =>
      computeKastner({
        year,
        month,
        day,
        minutes: Math.max(1, Math.min(240, Math.round(minutes) || 60)),
        mode,
        sky,
        hilal,
        obs: {name: place, lat: location.lat, lon: location.lon, height: location.height || 0, tz: tzHours(location)},
      }),
    [year, month, day, minutes, mode, sky, hilal, location, place],
  );
  const modeLabel = KASTNER_MODES.find((m) => m.id === mode)!.label;
  const axisOk = yMax > yMin && yStep > 0 && (yMax - yMin) / yStep <= 200;
  const base = fileName("kurva-kastner", `${year}-${String(month).padStart(2, "0")}`, daySlug(day), placeSlug(location), modeLabel);

  return (
    <div className="grid gap-4">
      <Panel title="Parameter">
        <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Modus">
          {KASTNER_MODES.map((m) => (
            <Button key={m.id} size="sm" variant={m.id === mode ? "primary" : "secondary"} onPress={() => setMode(m.id)}>
              Kurva Modus {m.label}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <DaySwitch value={day} onChange={setDay} />
          <NumberField className="w-28" label="Menit" step="1" value={minutes} onChange={setMinutes} />
          <NumberField className="w-28" label="Y maks" value={yMax} onChange={setYMax} />
          <NumberField className="w-28" label="Y min" value={yMin} onChange={setYMin} />
          <NumberField className="w-28" label="Interval" value={yStep} onChange={setYStep} />
        </div>
        {mode !== KastnerMode.kasatMata && (
          <Disclosure className="mt-4">
            <Disclosure.Heading>
              <Disclosure.Trigger className="flex w-full items-center justify-between text-sm font-medium">
                Pengaturan faktor koreksi
                <Disclosure.Indicator />
              </Disclosure.Trigger>
            </Disclosure.Heading>
            <Disclosure.Content>
              <Disclosure.Body className="mt-3 grid gap-3">
                <div>
                  <div className="mb-1 text-sm text-muted">Kecerahan langit latar belakang</div>
                  <OpticsFields value={sky} withSeeing={false} onChange={setSky} />
                </div>
                <div>
                  <div className="mb-1 text-sm text-muted">Kecerahan hilal</div>
                  <OpticsFields value={hilal} withSeeing onChange={setHilal} />
                </div>
                <Button
                  className="justify-self-start"
                  size="sm"
                  variant="ghost"
                  onPress={() => {
                    setSky(DEFAULT_OPTICS);
                    setHilal(DEFAULT_OPTICS);
                  }}
                >
                  Kembalikan bawaan
                </Button>
              </Disclosure.Body>
            </Disclosure.Content>
          </Disclosure>
        )}
      </Panel>

      {!r ? (
        <p className="rounded-xl bg-warning-soft px-4 py-3 text-sm">{error}</p>
      ) : (
        <>
          <Panel
            title={
              <div>
                <div className="text-base font-medium">Kurva Visibilitas Hilal Kastner · {monthName} H</div>
                <div className="text-xs text-muted">
                  {place} · {r.masehi} · {modeLabel}
                </div>
              </div>
            }
            tools={
              <Button size="sm" variant="secondary" onPress={async () => svgRef.current && downloadBlob(await svgToPng(svgRef.current), `${base}.png`)}>
                <ArrowDownToLine />
                PNG
              </Button>
            }
          >
            {axisOk ? (
              <Chart r={r} svgRef={svgRef} yMax={yMax} yMin={yMin} yStep={yStep} />
            ) : (
              <p className="text-sm text-warning">Sumbu Y tidak valid (Y maks harus lebih besar dari Y min, interval &gt; 0).</p>
            )}
            <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs">
              {KASTNER_K.map((k) => (
                <span key={k.k} className="inline-flex items-center gap-1.5">
                  <span aria-hidden className="h-0.5 w-5" style={{background: k.color}} />k = {k.k} ({k.label})
                </span>
              ))}
              {TWILIGHT.map((t) => (
                <span key={t.key} className="inline-flex items-center gap-1.5">
                  <span aria-hidden className="w-5 border-t-2 border-dashed" style={{borderColor: t.color}} />
                  {t.label}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="w-5 border-t-2 border-dotted border-green-600" />
                Ambang Dm = {KASTNER_AMBANG_DM}
              </span>
            </div>
          </Panel>

          <Panel
            title="Ringkasan"
            tools={
              <DownloadButtons
                filename={base}
                tables={() => [
                  {
                    name: "Kurva Kastner",
                    meta: [
                      ["Bulan", `${monthName} H`],
                      ["Tanggal", r.masehi],
                      ["Lokasi", `${place} (${location.lat}, ${location.lon}, ${location.height || 0} m)`],
                      ["Modus", modeLabel],
                      ["Matahari terbenam", r.sunsetStr],
                      ...KASTNER_K.map((k, i): [string, string] => [`First visibility k = ${k.k}`, r.firstStr[i] ?? "-"]),
                      ...KASTNER_K.map((k, i): [string, string] => [`Best time k = ${k.k}`, r.maxStr[i] ?? "-"]),
                    ],
                    header: ["Menit", "Jam", ...KASTNER_K.map((k) => `Dm k=${k.k} (${k.label})`)],
                    rows: r.menit.map((m, j) => [m, addMinutes(r.sunsetStr, m), ...KASTNER_K.map((_, i) => Number(r.dm[i]![j]!.toFixed(8)))]),
                  },
                ]}
              />
            }
          >
            <div className="grid gap-6 md:grid-cols-3">
              <Rows
                rows={[
                  ["Matahari terbenam", r.sunsetStr],
                  ["Modus", modeLabel],
                  ...TWILIGHT.map((t): [string, string] => [t.label, r[t.key] >= 0 ? `${addMinutes(r.sunsetStr, r[t.key])} (+${r[t.key]} m)` : "-"]),
                ]}
              />
              <div>
                <div className="mb-1 text-sm font-semibold">First Visibility (Dm ≥ {KASTNER_AMBANG_DM})</div>
                <Rows rows={KASTNER_K.map((k, i) => [`Kondisi ${k.label} (k = ${k.k})`, r.firstStr[i] ?? "-"])} />
              </div>
              <div>
                <div className="mb-1 text-sm font-semibold">Best Time (Dm maksimum)</div>
                <Rows rows={KASTNER_K.map((k, i) => [`Kondisi ${k.label} (k = ${k.k})`, r.maxStr[i] ?? "-"])} />
              </div>
            </div>
            <p className="mt-3 text-xs text-muted">
              Dm = selisih kecerahan hilal terhadap langit latar (magnitudo); hilal mulai terlihat bila Dm ≥ {KASTNER_AMBANG_DM}. Dihitung
              dengan hitungKastner (@persislabs/persis-times) memakai lokasi & ketinggian di pengaturan — sama dengan Kurva Kastner di
              PERSIS Times.
            </p>
          </Panel>
        </>
      )}
    </div>
  );
}

export function HilalKastnerView() {
  return <HilalMonthShell tab="kastner">{(ctx) => <KastnerContent {...ctx} />}</HilalMonthShell>;
}
