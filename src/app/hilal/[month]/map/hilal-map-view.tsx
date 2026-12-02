"use client";

import {ArrowDownToLine} from "@gravity-ui/icons";
import {Button, Label, ProgressBar} from "@heroui/react";
import {useEffect, useMemo, useRef, useState} from "react";

import {ShaderMap} from "@/components/shader-map";
import type {MapType, ShaderMapHandle} from "@/components/shader-map";
import {CheckboxField, Panel, SelectField} from "@/components/ui";
import {TEXTURE_FRAGMENT_SHADER} from "@/lib/astro/shaders";
import {daySlug, fileName} from "@/lib/export";
import {computeMapGrid, MAP_CRITERIA, mapZone} from "@/lib/hilal";
import type {MapCriteria, MapGrid} from "@/lib/hilal";
import {useSettings} from "@/lib/settings";

import {DaySwitch, HilalMonthShell} from "../hilal-month-shell";
import type {HilalMonthContext} from "../hilal-month-shell";

const EARTH = "/images/earth_1600.jpg";
const NO_VALUES = {};

const RESOLUTIONS = [
  {id: 4, label: "Kasar (4°)"},
  {id: 3, label: "Sedang (3°)"},
  {id: 2, label: "Halus (2°, lebih lama)"},
];

let earthPromise: Promise<HTMLImageElement> | null = null;
function loadEarth() {
  earthPromise ??= new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = EARTH;
  });
  return earthPromise;
}

/** Gambar citra bumi + zona visibilitas (equirectangular) → data URL untuk tekstur peta. */
async function renderTexture(grid: MapGrid, criteria: MapCriteria, contour: boolean): Promise<string> {
  const earth = await loadEarth();
  const W = earth.naturalWidth;
  const H = earth.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(earth, 0, 0, W, H);

  const zones = MAP_CRITERIA.find((c) => c.id === criteria)!.zones;
  const cols = grid.lons.length;
  const rows = grid.lats.length;
  const small = document.createElement("canvas");
  small.width = cols;
  small.height = rows;
  const sctx = small.getContext("2d")!;
  const img = sctx.createImageData(cols, rows);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const r = grid.results[i]![j];
      const k = (i * cols + j) * 4;
      if (!r) {
        img.data.set([0, 0, 0, 150], k);
        continue;
      }
      const z = mapZone(criteria, r);
      if (z >= 0) {
        img.data.set([...zones[z]!.color, 170], k);
      } else if (r.geojdIjtimak > r.sunsetJD || r.moonGeoAltitude <= 0) {
        // Bulan di bawah ufuk / belum ijtimak.
        img.data.set([20, 20, 40, 150], k);
      } else {
        img.data.set([0, 0, 0, 0], k);
      }
    }
  }
  sctx.putImageData(img, 0, 0);
  const top = ((90 - (grid.lats[0]! + grid.step / 2)) / 180) * H;
  const bottom = ((90 - (grid.lats[rows - 1]! - grid.step / 2)) / 180) * H;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(small, 0, top, W, bottom - top);

  // Wilayah di luar grid (|lintang| > 60°) diredupkan.
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, 0, W, top);
  ctx.fillRect(0, bottom, W, H - bottom);

  if (contour) {
    // Titik kontur tinggi hilal (toposentris observed) tiap 1°: tandai sel yang melewati bilangan bulat.
    ctx.fillStyle = "rgba(255,235,59,0.9)";
    const cw = W / cols;
    const ch = (bottom - top) / rows;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols - 1; j++) {
        const a = grid.results[i]![j]?.moonTopoAltitudeObsCenter;
        const b = grid.results[i]![j + 1]?.moonTopoAltitudeObsCenter;
        const c = grid.results[i + 1]?.[j]?.moonTopoAltitudeObsCenter;
        for (const n of [b, c]) {
          if (a !== undefined && n !== undefined && a >= 0 && n >= 0 && Math.floor(a) !== Math.floor(n)) {
            ctx.fillRect((j + 0.5) * cw - 1.5, top + (i + 0.5) * ch - 1.5, 3, 3);
          }
        }
      }
    }
  }
  return canvas.toDataURL("image/png");
}

function HilalMap({year, month}: HilalMonthContext) {
  const mapRef = useRef<ShaderMapHandle>(null);
  const [day, setDay] = useState(0);
  const [step, setStep] = useState(3);
  const settings = useSettings();
  // Default mengikuti kriteria kalender di Pengaturan (MABIMS = kriteria PERSIS); Ummul Qura tidak punya peta.
  const [criteria, setCriteria] = useState<MapCriteria>(() =>
    settings.criteria === "TURKI" || settings.criteria === "WH" ? settings.criteria : "MABIMS",
  );
  const [contour, setContour] = useState(true);
  const [scale, setScale] = useState(100);
  const [type, setType] = useState<Extract<MapType, "mer" | "globe">>("mer");

  const key = `${year}-${month}-${day}-${step}`;
  const [grid, setGrid] = useState<{key: string; grid: MapGrid} | null>(null);
  const [progress, setProgress] = useState<{key: string; value: number}>({key: "", value: 0});

  useEffect(() => {
    let cancelled = false;
    computeMapGrid(
      year,
      month,
      day,
      step,
      (p) => setProgress({key, value: Math.round(p * 100)}),
      () => cancelled,
    ).then((g) => {
      if (g && !cancelled) {
        setGrid({key, grid: g});
      }
    });
    return () => {
      cancelled = true;
    };
  }, [year, month, day, step, key]);

  const ready = grid?.key === key;
  const [texture, setTexture] = useState<{id: string; url: string} | null>(null);
  const textureId = `${key}-${criteria}-${contour}`;
  useEffect(() => {
    if (!ready || !grid) {
      return;
    }
    let cancelled = false;
    renderTexture(grid.grid, criteria, contour).then((url) => {
      if (!cancelled) {
        setTexture({id: textureId, url});
      }
    });
    return () => {
      cancelled = true;
    };
  }, [ready, grid, criteria, contour, textureId]);

  const legend = useMemo(() => MAP_CRITERIA.find((c) => c.id === criteria)!, [criteria]);
  const computing = !ready;

  return (
    <Panel
      title={<DaySwitch value={day} onChange={setDay} />}
      tools={
        <Button
          isDisabled={!texture}
          size="sm"
          variant="secondary"
          onPress={() => mapRef.current?.downloadPNG(
              `${fileName("peta-hilal", `${year}-${String(month).padStart(2, "0")}`, criteria, daySlug(day))}.png`,
            )}
        >
          <ArrowDownToLine />
          Simpan PNG
        </Button>
      }
    >
      <div className="mb-4 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField
          className="lg:col-span-2"
          label="Kriteria Visibilitas"
          options={MAP_CRITERIA.map((c) => ({id: c.id, label: c.label}))}
          value={criteria}
          onChange={setCriteria}
        />
        <SelectField label="Resolusi grid" options={RESOLUTIONS} value={step} onChange={setStep} />
        <SelectField
          label="Proyeksi"
          options={[
            {id: "mer", label: "Equirectangular"},
            {id: "globe", label: "Globe"},
          ]}
          value={type}
          onChange={setType}
        />
        <label className="grid gap-1 text-sm">
          Ukuran ({scale}%)
          <input
            className="accent-accent"
            max={100}
            min={20}
            type="range"
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
          />
        </label>
        <CheckboxField isSelected={contour} label="Garis ketinggian hilal tiap 1°" onChange={setContour} />
      </div>

      {computing && (
        <ProgressBar
          aria-label="Progres peta"
          className="mb-3"
          value={progress.key === key ? progress.value : 0}
        >
          <Label>Menghitung peta… {progress.key === key ? progress.value : 0}%</Label>
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
      )}

      {texture && (
        <div className={type === "mer" ? "" : "mx-auto max-w-3xl"}>
          <ShaderMap
            ref={mapRef}
            fragmentShader={TEXTURE_FRAGMENT_SHADER}
            scale={scale}
            texture={texture.url}
            type={type}
            values={NO_VALUES}
          />
        </div>
      )}

      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
        {legend.zones.map((z) => (
          <li key={z.label} className="flex items-center gap-2">
            <span className="inline-block size-3 rounded-sm" style={{background: `rgb(${z.color.join(",")})`}} />
            {z.label}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span className="inline-block size-3 rounded-sm bg-[rgb(20,20,40)]" /> Bulan di bawah ufuk / belum ijtimak
        </li>
        {contour && (
          <li className="flex items-center gap-2">
            <span className="inline-block size-3 rounded-sm bg-[rgb(255,235,59)]" /> Garis ketinggian hilal tiap 1°
          </li>
        )}
      </ul>
      <p className="mt-2 text-xs text-muted">
        Dihitung per titik grid saat ghurub dengan PetaVisibilitasService (@persislabs/persis-times), seperti menu Peta
        di PERSIS Times.
      </p>
    </Panel>
  );
}

export function HilalMapView() {
  return <HilalMonthShell tab="map">{(ctx) => <HilalMap {...ctx} />}</HilalMonthShell>;
}
