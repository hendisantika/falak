"use client";

import {ArrowDownToLine, Xmark} from "@gravity-ui/icons";
import {Button} from "@heroui/react";
import {useMemo, useRef, useState} from "react";
import type {Ref} from "react";

import {SearchCombo} from "@/components/settings/settings-forms";
import {CheckboxField, downloadBlob, DownloadButtons, Panel} from "@/components/ui";
import {ALL_LOCATIONS} from "@/lib/astro/data";
import type {LocationData} from "@/lib/astro/data";
import {daySlug, fileName} from "@/lib/export";
import {
  computeKurva,
  criteriaBoundary,
  kKurvaKriteria,
  kurvaRefs,
  MAX_KURVA_CITIES,
  memenuhiMabims364G,
  ODEH_THRESHOLDS,
  odehBoundary,
  zonaOdeh,
} from "@/lib/kurva";
import type {KurvaCityInput, KurvaPoint, XY} from "@/lib/kurva";
import {useSettings} from "@/lib/settings";

import {DaySwitch, HilalMonthShell} from "../hilal-month-shell";
import type {HilalMonthContext} from "../hilal-month-shell";

/** Gaya kurva kriteria (mengikuti warna diagram PERSIS Times). */
const CRIT_STYLE: Record<string, {color: string; dash?: string}> = {
  qrnu: {color: "#34d399", dash: "6 5"},
  danjon: {color: "#c4b5fd", dash: "6 5"},
  istanbul: {color: "#38bdf8"},
  m364t: {color: "#cbd5e1"},
  m364g: {color: "#facc15"},
  m238: {color: "#e2e8f0", dash: "3 4"},
};
const ODEH_FILL = ["#1e3a5f", "#3b3f9e", "#1d4ed8", "#64748b"];
const ODEH_LABELS = ["A", "B", "C", "D"];
const CITY_COLORS = ["#f472b6", "#5eead4", "#f87171", "#facc15", "#a78bfa", "#fb923c", "#4ade80", "#60a5fa", "#e879f9", "#fde047", "#2dd4bf", "#fca5a5"];
const DEFAULT_CITY_NAMES = ["Sabang", "Yogyakarta", "Merauke"];

function zoneHours(zone: string) {
  const m = zone.match(/^([+-])(\d{2})(\d{2})?$/);
  return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) + Number(m[3] ?? 0) / 60) : 7;
}

function fromLocation(l: LocationData): KurvaCityInput {
  return {key: `loc-${l.id}`, name: l.name.split(",")[0]!.trim(), lat: l.lat, lon: l.lon, tz: zoneHours(l.zone)};
}

const fmt = (v: number, n = 2) => (Number.isFinite(v) ? v.toFixed(n) : "-");

/* ------------------------------------------------------------------ Diagram */

const W = 960;
const H = 600;
const PAD = {l: 44, r: 44, t: 16, b: 34};

function Diagram({
  points,
  refs,
  shown,
  showOdeh,
  colors,
  svgRef,
}: {
  points: KurvaPoint[];
  refs: ReturnType<typeof kurvaRefs>;
  shown: Set<string>;
  showOdeh: boolean;
  colors: Map<string, string>;
  svgRef: Ref<SVGSVGElement>;
}) {
  const valid = points.filter((p) => !p.belum);
  const dazMax = Math.max(12, ...valid.map((p) => Math.ceil(Math.abs(p.daz) + 1)));
  const yMin = -1;
  const yMax = Math.max(14, ...valid.map((p) => Math.ceil(p.altMari + 1)));
  const sx = (x: number) => PAD.l + ((x + dazMax) / (2 * dazMax)) * (W - PAD.l - PAD.r);
  const sy = (y: number) => PAD.t + ((yMax - y) / (yMax - yMin)) * (H - PAD.t - PAD.b);
  // `half` berurutan dari tepi luar ke tengah (daz = 0): kiri → tengah → kanan.
  const mirror = (half: XY[]): XY[] => [...half.map(([x, y]): XY => [-x, y]), ...[...half].reverse()];
  const path = (pts: XY[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join("");
  const hMin = -1.5;

  const odeh = ODEH_THRESHOLDS.map((t) => mirror(odehBoundary(t, refs, dazMax)));
  const crits = kKurvaKriteria.filter((c) => shown.has(c.id)).map((c) => ({c, pts: mirror(criteriaBoundary(c, refs, hMin, dazMax))}));

  return (
    <svg ref={svgRef} className="h-auto w-full rounded-xl" role="img" viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
      <title>Diagram posisi hilal saat ghurub</title>
      <defs>
        <linearGradient id="kv-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#0f2a44" />
          <stop offset="1" stopColor="#3b6ea5" />
        </linearGradient>
        <clipPath id="kv-clip">
          <rect height={H - PAD.t - PAD.b} width={W - PAD.l - PAD.r} x={PAD.l} y={PAD.t} />
        </clipPath>
      </defs>
      <rect fill="#0b1220" height={H} width={W} />
      <g clipPath="url(#kv-clip)">
        <rect fill="url(#kv-sky)" height={H} width={W} />
        {showOdeh && (
          <g opacity="0.55">
            <rect fill={ODEH_FILL[3]} height={H} width={W} />
            {[2, 1, 0].map((i) => {
              const pts = odeh[i]!;
              if (pts.length < 2) {
                return null;
              }
              return (
                <path
                  key={i}
                  d={`${path(pts)}L${sx(dazMax)},${sy(yMax + 5)}L${sx(-dazMax)},${sy(yMax + 5)}Z`}
                  fill={ODEH_FILL[i]}
                />
              );
            })}
          </g>
        )}
        {/* Grid */}
        {Array.from({length: yMax - yMin + 1}, (_, i) => yMin + i).map((y) => (
          <line key={`gy${y}`} stroke="#ffffff" strokeOpacity={y === 0 ? 0.6 : 0.08} x1={PAD.l} x2={W - PAD.r} y1={sy(y)} y2={sy(y)} />
        ))}
        {Array.from({length: 2 * dazMax + 1}, (_, i) => i - dazMax)
          .filter((x) => x % 2 === 0)
          .map((x) => (
            <line key={`gx${x}`} stroke="#ffffff" strokeOpacity={x === 0 ? 0.25 : 0.08} x1={sx(x)} x2={sx(x)} y1={PAD.t} y2={H - PAD.b} />
          ))}
        {/* Kurva kriteria */}
        {crits.map(({c, pts}) => (
          <path
            key={c.id}
            d={path(pts)}
            fill="none"
            stroke={CRIT_STYLE[c.id]?.color ?? "#fff"}
            strokeDasharray={CRIT_STYLE[c.id]?.dash}
            strokeWidth="1.6"
          />
        ))}
        {/* Matahari */}
        <circle cx={sx(0)} cy={sy(refs.sunMari)} fill="#fbbf24" r="9" />
        {/* Lokasi */}
        {valid.map((p) => {
          const color = colors.get(p.key) ?? "#fff";
          return (
            <g key={p.key}>
              <line stroke={color} strokeDasharray="2 3" strokeOpacity="0.5" x1={sx(0)} x2={sx(p.daz)} y1={sy(refs.sunMari)} y2={sy(p.altMari)} />
              <circle cx={sx(p.daz)} cy={sy(p.altMari)} fill={color} r="6" stroke="#0b1220" strokeWidth="1.5" />
              <text fill={color} fontSize="12" fontWeight="600" x={sx(p.daz) + 9} y={sy(p.altMari) + 4}>
                {p.name}
              </text>
            </g>
          );
        })}
      </g>
      {/* Label zona Odeh */}
      {showOdeh &&
        odeh.map((pts, i) => {
          const edge = pts[0];
          const above = i === 0 ? yMax : (odeh[i - 1]?.[0]?.[1] ?? yMax);
          const y = edge ? (Math.min(above, yMax) + Math.max(edge[1], yMin)) / 2 : null;
          return y === null ? null : (
            <text key={ODEH_LABELS[i]} fill="#e2e8f0" fontSize="14" fontWeight="700" x={PAD.l + 8} y={sy(y)}>
              {ODEH_LABELS[i]}
            </text>
          );
        })}
      {/* Label kriteria */}
      {crits.map(({c, pts}, idx) => {
        const right = pts[pts.length - 1];
        // Label kriteria dengan syarat tinggi yang sama ditumpuk ke bawah.
        const stack = crits.slice(0, idx).filter((o) => o.c.altMari !== null && o.c.altMari === c.altMari).length;
        if (!right) {
          return null;
        }
        const top = pts.reduce((a, b) => (b[1] > a[1] ? b : a), pts[0]!);
        const [x, y] = c.altMari === null ? [0, top[1]] : [right[0], right[1]];
        return (
          <text
            key={`l${c.id}`}
            fill={CRIT_STYLE[c.id]?.color ?? "#fff"}
            fontSize="11"
            fontWeight="600"
            textAnchor={c.altMari === null ? "middle" : "end"}
            x={c.altMari === null ? sx(x) : W - PAD.r - 4}
            y={sy(y) - 5 + stack * 15}
          >
            {c.shortLabel}
          </text>
        );
      })}
      {/* Sumbu */}
      {Array.from({length: yMax - yMin + 1}, (_, i) => yMin + i).map((y) => (
        <text key={`ty${y}`} fill="#cbd5e1" fontSize="11" textAnchor="start" x={W - PAD.r + 6} y={sy(y) + 4}>
          {y}°
        </text>
      ))}
      {Array.from({length: 2 * dazMax + 1}, (_, i) => i - dazMax)
        .filter((x) => x % 2 === 0)
        .map((x) => (
          <text key={`tx${x}`} fill="#cbd5e1" fontSize="11" textAnchor="middle" x={sx(x)} y={H - PAD.b + 16}>
            {x}°
          </text>
        ))}
      <text fill="#94a3b8" fontSize="11" textAnchor="middle" x={W / 2} y={H - 4}>
        Beda azimut Bulan − Matahari (°) · Tinggi mar&apos;i (°)
      </text>
    </svg>
  );
}

async function svgToPng(svg: SVGSVGElement): Promise<Blob> {
  const xml = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([xml], {type: "image/svg+xml;charset=utf-8"}));
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = W * 2;
    canvas.height = H * 2;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG gagal"))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* ------------------------------------------------------------------ View */

function CurveContent({year, month, monthName}: HilalMonthContext) {
  const {location} = useSettings();
  const [day, setDay] = useState(0);
  const [extra, setExtra] = useState<KurvaCityInput[]>(() =>
    DEFAULT_CITY_NAMES.map((n) => ALL_LOCATIONS.find((l) => l.name.split(",")[0] === n)).filter((l): l is LocationData => !!l).map(fromLocation),
  );
  const [withMine, setWithMine] = useState(true);
  const [shown, setShown] = useState<Set<string>>(() => new Set(kKurvaKriteria.map((c) => c.id)));
  const [showOdeh, setShowOdeh] = useState(true);
  const svgRef = useRef<SVGSVGElement>(null);

  const cities = useMemo<KurvaCityInput[]>(
    () => [
      ...(withMine
        ? [{key: "mine", name: location.name?.split(",")[0] || `${location.lat.toFixed(4)}, ${location.lon.toFixed(4)}`, lat: location.lat, lon: location.lon, tz: (location.offset || 420) / 60}]
        : []),
      ...extra,
    ],
    [withMine, location, extra],
  );
  const result = useMemo(() => computeKurva(year, month, day, cities), [year, month, day, cities]);
  const refs = useMemo(() => kurvaRefs(result.points), [result.points]);
  const colors = useMemo(() => new Map(cities.map((c, i) => [c.key, CITY_COLORS[i % CITY_COLORS.length]!])), [cities]);
  const meta = result.meta;
  const base = fileName("kurva-visibilitas", `${year}-${String(month).padStart(2, "0")}`, daySlug(day));

  const toggle = (id: string, on: boolean) =>
    setShown((prev) => {
      const next = new Set(prev);
      if (on) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });

  return (
    <div className="grid gap-4">
      <Panel
        title={
          <div>
            <div className="text-base font-medium">Visibilitas Hilal Awal {monthName} H</div>
            {meta && (
              <div className="text-xs text-muted">
                Ijtimak {meta.ijtimakDate} {meta.ijtimakTime} WIB · Posisi hilal pada {meta.hitungDate}
              </div>
            )}
          </div>
        }
        tools={
          <>
            <DaySwitch value={day} onChange={setDay} />
            <Button
              size="sm"
              variant="secondary"
              onPress={async () => svgRef.current && downloadBlob(await svgToPng(svgRef.current), `${base}.png`)}
            >
              <ArrowDownToLine />
              PNG
            </Button>
          </>
        }
      >
        <Diagram colors={colors} points={result.points} refs={refs} shown={shown} showOdeh={showOdeh} svgRef={svgRef} />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Kriteria">
          <div className="grid gap-2 sm:grid-cols-2">
            {kKurvaKriteria.map((c) => (
              <div key={c.id} className="flex items-center gap-2 text-sm">
                <svg aria-hidden className="shrink-0 rounded bg-[#0f2a44]" height="10" width="28">
                  <line stroke={CRIT_STYLE[c.id]?.color} strokeDasharray={CRIT_STYLE[c.id]?.dash} strokeWidth="2.5" x1="2" x2="26" y1="5" y2="5" />
                </svg>
                <CheckboxField isSelected={shown.has(c.id)} label={c.label} onChange={(on) => toggle(c.id, on)} />
              </div>
            ))}
            <div className="flex items-center gap-2 text-sm">
              <span aria-hidden className="h-2.5 w-7 shrink-0 rounded bg-gradient-to-r from-[#1e3a5f] via-[#3b3f9e] to-[#64748b]" />
              <CheckboxField isSelected={showOdeh} label="Zona Odeh (2005)" onChange={setShowOdeh} />
            </div>
          </div>
        </Panel>
        <Panel title={`Lokasi yang Ditampilkan · ${cities.length}/${MAX_KURVA_CITIES}`}>
          <div className="mb-3 flex flex-wrap gap-2">
            {cities.map((c) => (
              <span key={c.key} className="inline-flex items-center gap-1.5 rounded-full bg-default/60 py-1 pr-1 pl-2.5 text-sm">
                <span aria-hidden className="size-2.5 rounded-full" style={{background: colors.get(c.key)}} />
                {c.key === "mine" ? `Lokasi Saya (${c.name})` : c.name}
                <button
                  aria-label={`Hapus ${c.name}`}
                  className="rounded-full p-0.5 hover:bg-default"
                  type="button"
                  onClick={() => (c.key === "mine" ? setWithMine(false) : setExtra((prev) => prev.filter((x) => x.key !== c.key)))}
                >
                  <Xmark className="size-3.5" />
                </button>
              </span>
            ))}
          </div>
          {cities.length < MAX_KURVA_CITIES ? (
            <SearchCombo
              getText={(l) => l.name}
              items={ALL_LOCATIONS}
              label="Tambah lokasi"
              selectedKey={null}
              onSelect={(l) => {
                const c = fromLocation(l);
                setExtra((prev) => (prev.some((x) => x.key === c.key) ? prev : [...prev, c]));
              }}
            />
          ) : (
            <p className="text-sm text-muted">Maksimal {MAX_KURVA_CITIES} lokasi.</p>
          )}
          {!withMine && (
            <Button className="mt-2" size="sm" variant="ghost" onPress={() => setWithMine(true)}>
              Tampilkan Lokasi Saya
            </Button>
          )}
        </Panel>
      </div>

      <Panel
        title="Parameter Hilal saat Ghurub"
        tools={
          <DownloadButtons
            filename={base}
            isDisabled={!result.points.length}
            tables={() => [
              {
                name: "Kurva Visibilitas",
                meta: [
                  ["Bulan", `${monthName} H`],
                  ["Ijtimak", meta ? `${meta.ijtimakDate} ${meta.ijtimakTime} WIB` : "-"],
                  ["Posisi hilal pada", meta?.hitungDate ?? "-"],
                ],
                header: [
                  "Lokasi",
                  "Lintang",
                  "Bujur",
                  "Alt mar'i (°)",
                  "Alt hakiki (°)",
                  "Elong. G (°)",
                  "Elong. T (°)",
                  "ΔAz (°)",
                  "Matahari mar'i (°)",
                  "364G",
                  "Odeh",
                ],
                rows: result.points.map((p) => {
                  const c = cities.find((x) => x.key === p.key);
                  return p.belum
                    ? [p.name, c?.lat ?? null, c?.lon ?? null, "Belum ijtimak saat ghurub"]
                    : [
                        p.name,
                        c?.lat ?? null,
                        c?.lon ?? null,
                        Number(p.altMari.toFixed(4)),
                        Number(p.altTopo.toFixed(4)),
                        Number(p.eloGeo.toFixed(4)),
                        Number(p.eloTopo.toFixed(4)),
                        Number(p.daz.toFixed(4)),
                        Number(p.sunMari.toFixed(4)),
                        memenuhiMabims364G(p) ? "Ya" : "Tidak",
                        zonaOdeh(p) ?? "-",
                      ];
                }),
              },
            ]}
          />
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-2 pr-3 font-medium">Lokasi</th>
                <th className="px-2 py-2 text-right font-medium">Alt mar&apos;i</th>
                <th className="px-2 py-2 text-right font-medium">Elong. G</th>
                <th className="px-2 py-2 text-right font-medium">Elong. T</th>
                <th className="px-2 py-2 text-right font-medium">ΔAz</th>
                <th className="px-2 py-2 text-center font-medium">364G</th>
                <th className="px-2 py-2 text-center font-medium">Odeh</th>
              </tr>
            </thead>
            <tbody>
              {result.points.map((p) => (
                <tr key={p.key} className="border-t border-separator">
                  <td className="py-1.5 pr-3">
                    <span aria-hidden className="mr-2 inline-block size-2.5 rounded-full" style={{background: colors.get(p.key)}} />
                    {p.name}
                  </td>
                  {p.belum ? (
                    <td className="px-2 py-1.5 text-center text-muted" colSpan={6}>
                      Belum ijtimak saat ghurub
                    </td>
                  ) : (
                    <>
                      <td className="px-2 py-1.5 text-right tabular-nums">{fmt(p.altMari)}°</td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{fmt(p.eloGeo)}°</td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{fmt(p.eloTopo)}°</td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{fmt(p.daz, 1)}°</td>
                      <td className="px-2 py-1.5 text-center">{memenuhiMabims364G(p) ? "✓" : "✗"}</td>
                      <td className="px-2 py-1.5 text-center font-semibold">{zonaOdeh(p) ?? "-"}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">
          Sumbu X: beda azimut hilal−Matahari. Sumbu Y: tinggi mar&apos;i (toposentris, diukur dari ufuk mar&apos;i); ufuk hakiki
          0,5667° di atasnya. Busur elongasi dihitung sebagai jarak sudut sejati lalu diubah ke tinggi mar&apos;i dengan refraksi;
          untuk kriteria elongasi geosentris (QRNU-99G, TURKI-58G, MABIMS/PERSIS/IRNU-364G) lingkaran berpusat di Matahari diturunkan
          sejauh paralaks Bulan. Dihitung dengan computeKurvaVisib (@persislabs/persis-times), elevasi 0, sama dengan Kurva Visib di
          PERSIS Times.
        </p>
      </Panel>
    </div>
  );
}

export function HilalCurveView() {
  return <HilalMonthShell tab="curve">{(ctx) => <CurveContent {...ctx} />}</HilalMonthShell>;
}
