"use client";

import {ArrowDownToLine, ArrowRotateLeft, Pause, Play} from "@gravity-ui/icons";
import {Button, Input, Label, TextField} from "@heroui/react";
import {useEffect, useMemo, useRef, useState} from "react";

import {CheckboxField, DownloadButtons, PageHeader, Panel, SelectField} from "@/components/ui";
import {Rows} from "@/app/(app)/solar-eclipse/[date]/eclipse-info-view";
import {
  BODY_LABEL,
  formatBeta,
  formatDayLength,
  formatDeg,
  formatHa,
  formatHm,
  SEASON_PRESETS,
  sphereState,
} from "@/lib/celestial";
import type {BodyPosition, SphereMode, SphereObject} from "@/lib/celestial";
import {calendarFromJd, julianDayOf} from "@/lib/convert";
import {fileName, placeSlug} from "@/lib/export";
import {useSettings} from "@/lib/settings";

import {CelestialScene} from "./celestial-scene";
import type {CelestialSceneHandle, SceneOptions} from "./celestial-scene";

const MODES: {id: SphereMode; label: string}[] = [
  {id: "horizon", label: "Koordinat Horizon"},
  {id: "equator", label: "Koordinat Ekuator"},
  {id: "ecliptic", label: "Koordinat Ekliptika"},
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

function Slider({label, value, min, max, step, onChange, format}: {label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; format: (v: number) => string}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="flex justify-between gap-2">
        <span>{label}</span>
        <span className="font-mono tabular-nums text-muted">{format(value)}</span>
      </span>
      <input className="accent-accent" max={max} min={min} step={step} type="range" value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

const fmtLat = (v: number) => `${Math.abs(v).toFixed(1)}° ${v < 0 ? "LS" : "LU"}`;
const fmtLon = (v: number) => `${Math.abs(v).toFixed(2)}° ${v < 0 ? "B" : "T"}`;

function bodyRows(b: BodyPosition, haSigned: boolean): [string, string][] {
  return [
    ["Bujur ekliptika λ", formatDeg(b.lambda)],
    ["Lintang ekliptika β", formatBeta(b.beta)],
    ["Asensiorekta α", formatHm(b.ra / 15)],
    ["Deklinasi δ", formatDeg(b.dec)],
    ["Sudut jam H", formatHa(b.ha, haSigned)],
    ["Azimut Az", formatDeg(b.az)],
    ["Tinggi h", formatDeg(b.alt)],
    [b.id === "sun" ? "Lama siang" : "Lama di atas ufuk", formatDayLength(b)],
  ];
}

export function CelestialSphereView() {
  const {location} = useSettings();
  const scene = useRef<CelestialSceneHandle>(null);
  const [mode, setMode] = useState<SphereMode>("horizon");
  const [object, setObject] = useState<SphereObject>("sun");
  const [star, setStar] = useState({az: 146.8, alt: 45});
  const [lat, setLat] = useState(location.lat);
  const [lon, setLon] = useState(location.lon);
  const [jd, setJd] = useState(nowJd);
  const [eqCoord, setEqCoord] = useState<"ra" | "ha">("ra");
  const [haSigned, setHaSigned] = useState(false);
  const [labels, setLabels] = useState(true);
  const [grid, setGrid] = useState(true);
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
  const setDateTime = (date: string, time: string) => {
    const [y, m, d] = date.split("-").map(Number);
    const [hh, mm] = time.split(":").map(Number);
    if ([y, m, d, hh, mm].every((v) => Number.isFinite(v)) && y) {
      setJd(julianDayOf({year: y, month: m!, day: d!}, hh!, mm!, 0, 0));
    }
  };

  const state = useMemo(() => sphereState({jd, lat, lon, object, star}), [jd, lat, lon, object, star]);
  const options = useMemo<SceneOptions>(() => ({mode, lat, eqCoord, haSigned, labels, grid}), [mode, lat, eqCoord, haSigned, labels, grid]);
  const sameAsSetting = lat === location.lat && lon === location.lon;
  const place = placeSlug({name: sameAsSetting ? location.name : undefined, lat, lon});
  const fname = fileName("bola-langit", `${dateStr}-${timeStr.replace(":", "")}ut`, place, object === "both" ? "matahari-bulan" : BODY_LABEL[object]);

  return (
    <>
      <PageHeader title="Bola Langit" />
      <div className="mb-4 flex flex-wrap gap-2">
        {MODES.map((m) => (
          <Button key={m.id} size="sm" variant={m.id === mode ? "primary" : "secondary"} onPress={() => setMode(m.id)}>
            {m.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel
          title={MODES.find((m) => m.id === mode)!.label}
          tools={
            <div className="flex flex-wrap gap-1.5">
              <Button size="sm" variant={playing ? "primary" : "secondary"} onPress={() => setPlaying((p) => !p)}>
                {playing ? <Pause /> : <Play />}
                {playing ? "Jeda" : "Putar"}
              </Button>
              <Button size="sm" variant="secondary" onPress={() => scene.current?.resetView("3d")}>
                <ArrowRotateLeft />
                3D
              </Button>
              <Button size="sm" variant="secondary" onPress={() => scene.current?.resetView("top")}>
                Atas
              </Button>
              <Button size="sm" variant="secondary" onPress={() => scene.current?.resetView("south")}>
                Selatan
              </Button>
              <Button size="sm" variant="secondary" onPress={() => scene.current?.downloadPNG(`${fname}.png`)}>
                <ArrowDownToLine />
                PNG
              </Button>
            </div>
          }
        >
          <CelestialScene ref={scene} options={options} state={state} />
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            <CheckboxField isSelected={labels} label="Label" onChange={setLabels} />
            <CheckboxField isSelected={grid} label="Grid koordinat" onChange={setGrid} />
            {mode === "equator" && (
              <>
                <SelectField
                  className="w-44"
                  label="Koordinat"
                  options={[
                    {id: "ra", label: "Asensiorekta (α)"},
                    {id: "ha", label: "Sudut Jam (H)"},
                  ]}
                  value={eqCoord}
                  onChange={setEqCoord}
                />
                <SelectField
                  className="w-44"
                  label="Format H"
                  options={[
                    {id: "24", label: "0–24j"},
                    {id: "pm", label: "B+ / T− (±12j)"},
                  ]}
                  value={haSigned ? "pm" : "24"}
                  onChange={(v) => setHaSigned(v === "pm")}
                />
              </>
            )}
          </div>
          <p className="mt-3 text-xs text-muted">
            Seret untuk memutar, gulir untuk zoom. U/T/S/B = Utara/Timur/Selatan/Barat; KLU/KLS = Kutub Langit Utara/Selatan;
            KEU/KES = Kutub Ekliptika Utara/Selatan; γ = titik Aries.
          </p>
        </Panel>

        <div className="grid content-start gap-4">
          <Panel title="Objek & Pengamat">
            <div className="grid gap-3">
              <SelectField label="Objek" options={OBJECTS} value={object} onChange={setObject} />
              {object === "star" && (
                <>
                  <Slider format={(v) => `${v.toFixed(1)}°`} label="Azimut bintang" max={360} min={0} step={0.1} value={star.az} onChange={(az) => setStar((s) => ({...s, az}))} />
                  <Slider format={(v) => `${v.toFixed(1)}°`} label="Tinggi bintang" max={90} min={-90} step={0.1} value={star.alt} onChange={(alt) => setStar((s) => ({...s, alt}))} />
                </>
              )}
              <Slider format={fmtLat} label="Lintang" max={90} min={-90} step={0.1} value={lat} onChange={setLat} />
              <Slider format={fmtLon} label="Bujur" max={180} min={-180} step={0.01} value={lon} onChange={setLon} />
              {!sameAsSetting && (
                <Button size="sm" variant="ghost" onPress={() => { setLat(location.lat); setLon(location.lon); }}>
                  Kembali ke {location.name.split(",")[0]}
                </Button>
              )}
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
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="secondary" onPress={() => setJd(nowJd())}>
                  Sekarang
                </Button>
                {SEASON_PRESETS.map((p) => (
                  <Button key={p.label} size="sm" variant="ghost" onPress={() => setJd(julianDayOf({year: cal.year, month: p.month, day: p.day}, 12, 0, 0, 0))}>
                    {p.label}
                  </Button>
                ))}
              </div>
            </div>
          </Panel>

          <Panel
            title="Posisi"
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
                    rows: bodyRows(state.bodies[0]!, haSigned).map(([k], i) => [k, ...state.bodies.map((b) => bodyRows(b, haSigned)[i]![1])]),
                  },
                ]}
              />
            }
          >
            <Rows
              rows={[
                ["LST", formatHm(state.lst / 15)],
                ["Kemiringan ekliptika ε", formatDeg(state.eps, 4)],
                ["ΔT", `${state.deltaT.toFixed(1)} detik`],
                ["JD (UT)", jd.toFixed(5)],
              ]}
            />
            {state.bodies.map((b) => (
              <div key={b.id} className="mt-3">
                <div className="text-sm font-semibold">{BODY_LABEL[b.id]}</div>
                <Rows rows={bodyRows(b, haSigned)} />
              </div>
            ))}
            <p className="mt-3 text-xs text-muted">
              Posisi apparent geosentris dan sudut jam dari library PERSIS TIMES (@persislabs/persis-times, ΔT otomatis). LST
              dihitung dari tanggal, jam UT, dan bujur pengamat. Lama siang Matahari memakai tinggi −0°50′.
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
