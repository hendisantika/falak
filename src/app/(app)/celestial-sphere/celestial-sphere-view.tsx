"use client";

import {ArrowDownToLine, ArrowRotateLeft, CircleInfo, Compass, Globe, Pause, Person, Play, Sun} from "@gravity-ui/icons";
import {Button, Input, Label, TextField} from "@heroui/react";
import type {ReactNode} from "react";
import {useEffect, useMemo, useRef, useState} from "react";

import {CheckboxField, DownloadButtons, PageHeader, Panel} from "@/components/ui";
import {
  BODY_LABEL,
  formatBeta,
  formatDayLength,
  formatDeg,
  formatHa,
  formatHm,
  nearestPhase,
  norm360,
  PHASES,
  phaseName,
  SEASON_PRESETS,
  sphereState,
} from "@/lib/celestial";
import type {BodyId, BodyPosition, SphereMode, SphereObject} from "@/lib/celestial";
import {calendarFromJd, julianDayOf} from "@/lib/convert";
import {fileName, placeSlug} from "@/lib/export";
import {useSettings} from "@/lib/settings";

import {CelestialScene, VIEW_LABELS} from "./celestial-scene";
import type {CelestialSceneHandle, SceneOptions, SphereView} from "./celestial-scene";
import {defaults, LABEL_DEFS, LINE_DEFS} from "./sphere-options";
import type {ToggleDef, Toggles} from "./sphere-options";

const MODES: {id: SphereMode; label: string; icon: ReactNode}[] = [
  {id: "horizon", label: "Koordinat Horizon", icon: <Compass />},
  {id: "equator", label: "Koordinat Ekuator", icon: <Globe />},
  {id: "ecliptic", label: "Koordinat Ekliptika", icon: <Sun />},
];
const OBJECTS: {id: SphereObject; label: string}[] = [
  {id: "star", label: "Bintang"},
  {id: "sun", label: "Matahari"},
  {id: "moon", label: "Bulan"},
  {id: "both", label: "Keduanya"},
];
/** Langkah animasi: 10 menit tiap 120 ms. */
const PLAY_STEP = 10 / 1440;
const pad = (n: number) => String(n).padStart(2, "0");

function nowJd() {
  return Math.round(Date.now() / 60000) / 1440 + 2440587.5;
}

/** Tombol pilihan bersambung (segmented). */
function Segmented<T extends string>({label, value, options, onChange}: {label: string; value: T; options: {id: T; label: string}[]; onChange: (v: T) => void}) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-16 shrink-0 text-muted">{label}</span>
      <div aria-label={label} className="grid flex-1 overflow-hidden rounded-full ring-1 ring-separator" role="radiogroup" style={{gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`}}>
        {options.map((o) => (
          <button
            key={o.id}
            aria-checked={value === o.id}
            className={"truncate border-l border-separator px-2 py-1.5 text-xs first:border-l-0 " + (value === o.id ? "bg-zamrud/15 font-semibold text-zamrud" : "hover:bg-default/60")}
            role="radio"
            type="button"
            onClick={() => onChange(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Slider dengan kotak nilai di kiri (seperti PERSIS Times). */
function Slider({label, value, min, max, step, onChange, display}: {label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; display: string}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="w-9 shrink-0 text-right text-muted">{label}</span>
      <span className="w-24 shrink-0 rounded-lg bg-default/50 px-2 py-1 text-center font-mono text-xs font-semibold tabular-nums">{display}</span>
      <input aria-label={label} className="min-w-0 flex-1 accent-[var(--color-zamrud,#0f6b4f)]" max={max} min={min} step={step} type="range" value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function ToggleGroup({title, defs, mode, value, onChange}: {title: string; defs: ToggleDef[]; mode: SphereMode; value: Toggles; onChange: (v: Toggles) => void}) {
  const items = defs.filter((d) => d.modes.includes(mode));
  const setAll = (on: boolean) => onChange({...value, ...Object.fromEntries(items.map((d) => [d.key, on]))});
  return (
    <Panel title={title}>
      <div className="mb-2 flex gap-4 text-xs">
        <button className="text-zamrud hover:underline" type="button" onClick={() => setAll(true)}>
          Tampilkan semua
        </button>
        <button className="text-zamrud hover:underline" type="button" onClick={() => setAll(false)}>
          Sembunyikan semua
        </button>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
        {items.map((d) => (
          <CheckboxField key={d.key} isSelected={!!value[d.key]} label={d.label} onChange={(v) => onChange({...value, [d.key]: v})} />
        ))}
      </div>
    </Panel>
  );
}

const fmtLat = (v: number) => `${Math.abs(v).toFixed(1)}° ${v < 0 ? "LS" : "LU"}`;
const fmtLon = (v: number) => `${Math.abs(v).toFixed(2)}° ${v < 0 ? "B" : "T"}`;

function bodyRows(b: BodyPosition, haSigned: boolean, elong: number | null): [string, string][] {
  const rows: [string, string][] = [
    ["Bujur ekliptika (λ)", formatDeg(b.lambda)],
    ["Lintang ekliptika (β)", formatBeta(b.beta)],
    ["Asensiorekta (α)", formatHm(b.ra / 15)],
    ["Deklinasi (δ)", formatDeg(b.dec)],
    ["Sudut jam (H)", formatHa(b.ha, haSigned)],
    ["Azimut (Az)", formatDeg(b.az)],
    ["Tinggi (h)", formatDeg(b.alt)],
  ];
  if (b.id === "moon") {
    rows.push(
      ["Tinggi geosentris", formatDeg(b.altGeo)],
      ["Elongasi", formatDeg(b.elongation ?? 0)],
      ["Iluminasi", `${((b.fraction ?? 0) * 100).toFixed(0)}%`],
      ["Fase", elong === null ? "—" : phaseName(elong)],
      ["Jarak", `${Math.round(b.distance ?? 0).toLocaleString("id-ID")} km`],
    );
  }
  rows.push([b.id === "sun" ? "Lama siang" : "Lama di atas ufuk", formatDayLength(b)]);
  return rows;
}

function DataBox({title, rows}: {title: string; rows: [string, string][]}) {
  return (
    <fieldset className="rounded-xl px-3 pb-2 ring-1 ring-separator">
      <legend className="px-1 text-xs italic text-muted">{title}</legend>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-right text-muted">{k}:</dt>
            <dd className="font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    </fieldset>
  );
}

const ICON_BTN = "grid size-9 place-items-center rounded-full ring-1 ring-white/15 transition-colors hover:bg-white/10";

export function CelestialSphereView() {
  const {location} = useSettings();
  const scene = useRef<CelestialSceneHandle>(null);
  const [mode, setMode] = useState<SphereMode>("horizon");
  const [object, setObject] = useState<SphereObject>("star");
  const [star, setStar] = useState({az: 146.8, alt: 45});
  const [lat, setLat] = useState(location.lat);
  const [lon, setLon] = useState(location.lon);
  const [jd, setJd] = useState(nowJd);
  const [eqCoord, setEqCoord] = useState<"ra" | "ha">("ra");
  const [haSigned, setHaSigned] = useState(false);
  const [arcBody, setArcBody] = useState<BodyId>("sun");
  const [labels, setLabels] = useState(() => defaults(LABEL_DEFS));
  const [lines, setLines] = useState(() => defaults(LINE_DEFS));
  const [earth, setEarth] = useState(false);
  const [earthSize, setEarthSize] = useState(0.3);
  const [observer, setObserver] = useState(true);
  const [info, setInfo] = useState(false);
  const [view, setView] = useState<SphereView>("standard");
  const [viewMenu, setViewMenu] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) {
      return;
    }
    const timer = setInterval(() => setJd((v) => v + PLAY_STEP), 120);
    return () => clearInterval(timer);
  }, [playing]);

  const cal = calendarFromJd(jd, 0);
  const dateStr = `${cal.year}-${pad(cal.month)}-${pad(cal.day)}`;
  const timeStr = cal.time.slice(0, 5);
  const dayStart = Math.floor(jd - 0.5) + 0.5;
  const minutes = Math.round((jd - dayStart) * 1440);
  const jan1 = julianDayOf({year: cal.year, month: 1, day: 1}, 0, 0, 0, 0);
  const dec31 = julianDayOf({year: cal.year, month: 12, day: 31}, 0, 0, 0, 0);
  const setDateTime = (date: string, time: string) => {
    const [y, m, d] = date.split("-").map(Number);
    const [hh, mm] = time.split(":").map(Number);
    if ([y, m, d, hh, mm].every((v) => Number.isFinite(v)) && y) {
      setJd(julianDayOf({year: y, month: m!, day: d!}, hh!, mm!, 0, 0));
    }
  };

  const state = useMemo(() => sphereState({jd, lat, lon, object, star}), [jd, lat, lon, object, star]);
  const sun = state.bodies.find((b) => b.id === "sun");
  const moon = state.bodies.find((b) => b.id === "moon");
  const elong = sun && moon ? norm360(moon.lambda - sun.lambda) : null;
  // Fase Bulan saja tetap butuh posisi Matahari.
  const moonElong = useMemo(() => {
    if (object !== "moon") {
      return elong;
    }
    const s = sphereState({jd, lat, lon, object: "sun", star}).bodies[0]!;
    return norm360(state.bodies[0]!.lambda - s.lambda);
  }, [object, elong, jd, lat, lon, star, state]);

  const options = useMemo<SceneOptions>(
    () => ({mode, lat, lon, eqCoord, haSigned, labels, lines, arcBody, earth, earthSize, observer}),
    [mode, lat, lon, eqCoord, haSigned, labels, lines, arcBody, earth, earthSize, observer],
  );
  const sameAsSetting = lat === location.lat && lon === location.lon;
  const place = placeSlug({name: sameAsSetting ? location.name : undefined, lat, lon});
  const fname = fileName("bola-langit", `${dateStr}-${timeStr.replace(":", "")}ut`, place, object === "both" ? "matahari-bulan" : BODY_LABEL[object]);
  const isStar = object === "star";

  return (
    <>
      <PageHeader title="Bola Langit" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="grid content-start gap-3">
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                aria-pressed={m.id === mode}
                className={"flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm ring-1 transition-colors " + (m.id === mode ? "bg-zamrud font-semibold text-white ring-zamrud" : "text-zamrud ring-zamrud/50 hover:bg-zamrud/10")}
                type="button"
                onClick={() => setMode(m.id)}
              >
                <span aria-hidden>{m.icon}</span>
                {m.label}
              </button>
            ))}
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-[#0b1120] text-slate-100">
            <CelestialScene ref={scene} options={options} state={state} />
            {earth && (
              <label className="flex items-center gap-3 px-6 pb-1 text-xs text-slate-300">
                Ukuran bumi
                <input aria-label="Ukuran bumi" className="flex-1 accent-sky-400" max={0.6} min={0.1} step={0.01} type="range" value={earthSize} onChange={(e) => setEarthSize(Number(e.target.value))} />
              </label>
            )}
            <div className="flex justify-center border-t border-white/10 py-3">
              <div className="relative flex gap-2 rounded-full bg-white/5 px-3 py-1.5 ring-1 ring-white/10">
                <button aria-label={playing ? "Jeda animasi" : "Putar animasi waktu"} className={ICON_BTN} title={playing ? "Jeda" : "Putar waktu (10 menit/langkah)"} type="button" onClick={() => setPlaying((p) => !p)}>
                  {playing ? <Pause /> : <Play />}
                </button>
                <button aria-expanded={viewMenu} aria-label="Sudut pandang" className={ICON_BTN + " text-[10px] font-bold"} title={`Sudut pandang: ${VIEW_LABELS[view]}`} type="button" onClick={() => setViewMenu((v) => !v)}>
                  3D
                </button>
                {viewMenu && (
                  <div className="absolute bottom-12 left-6 z-10 grid min-w-44 rounded-xl bg-white py-1 text-sm text-slate-800 shadow-lg" role="menu">
                    {(Object.keys(VIEW_LABELS) as SphereView[]).map((v) => (
                      <button
                        key={v}
                        className={"px-3 py-1.5 text-left hover:bg-slate-100 " + (v === view ? "font-semibold text-zamrud" : "")}
                        role="menuitem"
                        type="button"
                        onClick={() => {
                          setView(v);
                          setViewMenu(false);
                          scene.current?.setView(v);
                        }}
                      >
                        {VIEW_LABELS[v]}
                      </button>
                    ))}
                  </div>
                )}
                <button aria-label="Reset tampilan" className={ICON_BTN} title="Reset tampilan" type="button" onClick={() => scene.current?.setView(view)}>
                  <ArrowRotateLeft />
                </button>
                <button aria-label="Bola bumi" aria-pressed={earth} className={ICON_BTN + (earth ? " bg-sky-500/30" : "")} title="Tampilkan bola bumi" type="button" onClick={() => setEarth((v) => !v)}>
                  <Globe />
                </button>
                <button aria-label="Figur pengamat" aria-pressed={observer} className={ICON_BTN + (observer ? " bg-rose-500/30" : "")} title="Figur pengamat" type="button" onClick={() => setObserver((v) => !v)}>
                  <Person />
                </button>
                <button aria-label="Unduh gambar PNG" className={ICON_BTN} title="Unduh PNG" type="button" onClick={() => scene.current?.downloadPNG(`${fname}.png`)}>
                  <ArrowDownToLine />
                </button>
                <button aria-label="Keterangan" aria-pressed={info} className={ICON_BTN + (info ? " bg-white/15" : "")} title="Keterangan" type="button" onClick={() => setInfo((v) => !v)}>
                  <CircleInfo />
                </button>
              </div>
            </div>
          </div>
          {info && (
            <Panel title="Keterangan">
              <ul className="grid list-disc gap-1 pl-5 text-sm text-muted">
                <li>Seret untuk memutar bola, gulir/cubit untuk zoom; tombol 3D memilih sudut pandang.</li>
                <li>U/T/S/B = Utara/Timur/Selatan/Barat. KLU/KLS = Kutub Langit Utara/Selatan; KEU/KES = Kutub Ekliptika Utara/Selatan; γ = titik Aries (ekuinoks Maret).</li>
                <li>Mode horizon: azimut diukur dari utara ke timur, tinggi dari horizon. Mode ekuator: asensiorekta dari γ ke timur atau sudut jam dari meridian ke barat, deklinasi dari ekuator langit. Mode ekliptika: bujur λ dari γ sepanjang ekliptika, lintang β dari ekliptika.</li>
                <li>Az &amp; h toposentris dihitung dari permukaan bumi (paralaks Bulan diperhitungkan, tanpa refraksi); geosentris dari pusat bumi.</li>
                <li>Bola bumi hanya ilustrasi: kutub utaranya mengarah ke KLU dan lokasi pengamat ke zenit.</li>
              </ul>
            </Panel>
          )}
        </div>

        <div className="grid content-start gap-3">
          <Panel title="Pengamat">
            <div className="grid gap-2">
              <Slider display={fmtLat(lat)} label="Lat" max={90} min={-90} step={0.1} value={lat} onChange={setLat} />
              <Slider display={fmtLon(lon)} label="Lon" max={180} min={-180} step={0.01} value={lon} onChange={setLon} />
              {mode === "equator" && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="w-9 text-right text-muted">LST</span>
                  <span className="w-24 rounded-lg bg-default/50 px-2 py-1 text-center font-mono text-xs font-semibold">{formatHm(state.lst / 15)}</span>
                  <span className="text-xs text-muted">Dari tanggal, jam UT, dan bujur</span>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onPress={() => {
                    setJd(nowJd());
                    setLat(location.lat);
                    setLon(location.lon);
                  }}
                >
                  Sekarang
                </Button>
                <span className="text-xs text-muted">Tanggal & jam UT kini, lokasi dari Pengaturan</span>
              </div>
            </div>
          </Panel>

          <Panel
            title={isStar ? "Bintang" : "Matahari & Bulan"}
            tools={
              <DownloadButtons
                filename={fname}
                tables={() => [
                  {
                    name: "Bola Langit",
                    meta: [
                      ["Tanggal", `${dateStr} ${timeStr} UT`],
                      ["Lokasi", `${sameAsSetting ? location.name + " · " : ""}${fmtLat(lat)}, ${fmtLon(lon)}`],
                      ["JD", jd.toFixed(5)],
                      ["ΔT", `${state.deltaT.toFixed(1)} detik`],
                      ["LST", formatHm(state.lst / 15)],
                      ["Kemiringan ekliptika ε", formatDeg(state.eps, 4)],
                    ],
                    header: ["Besaran", ...state.bodies.map((b) => BODY_LABEL[b.id])],
                    // Baris mengikuti objek dengan data terbanyak (Bulan), sel kosong bila tidak berlaku.
                    rows: bodyRows(moon ?? state.bodies[0]!, haSigned, moonElong).map(([k]) => [
                      k,
                      ...state.bodies.map((b) => bodyRows(b, haSigned, moonElong).find((r) => r[0] === k)?.[1] ?? ""),
                    ]),
                  },
                ]}
              />
            }
          >
            <div className="grid gap-3">
              <Segmented label="Objek" options={OBJECTS} value={object} onChange={setObject} />
              {isStar ? (
                <>
                  <Slider display={`${star.az.toFixed(1)}°`} label="Az" max={360} min={0} step={0.1} value={star.az} onChange={(az) => setStar((s) => ({...s, az}))} />
                  <Slider display={`${star.alt.toFixed(1)}°`} label="Alt" max={90} min={-90} step={0.1} value={star.alt} onChange={(alt) => setStar((s) => ({...s, alt}))} />
                </>
              ) : (
                <>
                  {mode === "equator" && (
                    <Segmented
                      label="Koordinat"
                      options={[
                        {id: "ra", label: "Asensiorekta (α)"},
                        {id: "ha", label: "Sudut Jam (H)"},
                      ]}
                      value={eqCoord}
                      onChange={setEqCoord}
                    />
                  )}
                  <Slider display={`${cal.day} ${["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"][cal.month - 1]} ${cal.year}`} label="Tgl" max={Math.round(dec31 - jan1)} min={0} step={1} value={Math.round(dayStart - jan1)} onChange={(d) => setJd(jan1 + d + minutes / 1440)} />
                  <Slider display={`${Math.floor(minutes / 60)}j ${pad(minutes % 60)}m`} label="UT" max={1430} min={0} step={10} value={minutes} onChange={(m) => setJd(dayStart + m / 1440)} />
                  <div className="grid grid-cols-[1fr_7rem] gap-2">
                    <TextField type="date" value={dateStr} onChange={(v) => setDateTime(v, timeStr)}>
                      <Label>Tanggal</Label>
                      <Input />
                    </TextField>
                    <TextField type="time" value={timeStr} onChange={(v) => setDateTime(dateStr, v)}>
                      <Label>Jam (UT)</Label>
                      <Input />
                    </TextField>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {PHASES.map((p) => (
                      <Button key={p.label} className="px-1 text-xs" size="sm" variant="secondary" onPress={() => setJd(nearestPhase(jd, p.target))}>
                        {p.label}
                      </Button>
                    ))}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {SEASON_PRESETS.map((p) => (
                      <Button key={p.label} className="px-1 text-xs" size="sm" variant="ghost" onPress={() => setJd(julianDayOf({year: cal.year, month: p.month, day: p.day}, 12, 0, 0, 0))}>
                        {p.label}
                      </Button>
                    ))}
                  </div>
                  {object === "both" && (
                    <Segmented
                      label="Busur untuk"
                      options={[
                        {id: "sun", label: "Matahari"},
                        {id: "moon", label: "Bulan"},
                      ]}
                      value={arcBody}
                      onChange={setArcBody}
                    />
                  )}
                </>
              )}
              {state.bodies.map((b) => (
                <DataBox key={b.id} rows={bodyRows(b, haSigned, moonElong)} title={BODY_LABEL[b.id]} />
              ))}
              {elong !== null && sun && moon && (
                <DataBox
                  rows={[
                    ["λ Bulan − λ Matahari", formatDeg(elong > 180 ? elong - 360 : elong, 2)],
                    ["Elongasi geosentris", formatDeg(moon.elongation ?? 0, 2)],
                    ["Fase", phaseName(elong)],
                  ]}
                  title="Ijtimak"
                />
              )}
              <p className="text-xs text-muted">
                JD (UT) {jd.toFixed(5)} · ΔT {state.deltaT.toFixed(1)} detik · LST {formatHm(state.lst / 15)} · ε {formatDeg(state.eps, 4)}. Posisi apparent
                geosentris dan sudut jam dari library PERSIS TIMES (ΔT otomatis); Az &amp; h toposentris tanpa refraksi. LST dihitung dari tanggal,
                jam UT, dan bujur pengamat (WIB = UT + 7).
              </p>
              {mode === "equator" && (
                <div className="grid gap-2 border-t border-separator pt-3">
                  {!isStar && (
                    <p className="text-center text-sm">
                      Sudut Jam (H): <span className="font-semibold">{formatHa(state.bodies[0]!.ha, haSigned)}</span>
                      <br />
                      <span className="text-xs italic text-muted">Sudut Jam = LST − Asensiorekta</span>
                    </p>
                  )}
                  <Segmented
                    label="Format H"
                    options={[
                      {id: "24", label: "0 – 24 j"},
                      {id: "pm", label: "B+ / T− (±12 j)"},
                    ]}
                    value={haSigned ? "pm" : "24"}
                    onChange={(v) => setHaSigned(v === "pm")}
                  />
                </div>
              )}
            </div>
          </Panel>

          <ToggleGroup defs={LABEL_DEFS} mode={mode} title="Label" value={labels} onChange={setLabels} />
          <ToggleGroup defs={LINE_DEFS} mode={mode} title="Garis" value={lines} onChange={setLines} />
        </div>
      </div>
    </>
  );
}
