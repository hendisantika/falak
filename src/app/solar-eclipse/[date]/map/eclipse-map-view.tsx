"use client";

import {ArrowDownToLine, Pause, Play} from "@gravity-ui/icons";
import {Button, Label, Modal, ProgressBar} from "@heroui/react";
import {useEffect, useMemo, useRef, useState} from "react";

import {ShaderMap} from "@/components/shader-map";
import type {MapType, ShaderMapHandle, UniformValues} from "@/components/shader-map";
import {CheckboxField, Panel, SelectField} from "@/components/ui";
import {SOLAR_ECLIPSE_FRAGMENT_SHADER} from "@/lib/astro/shaders";
import {jdToDate} from "@/lib/astro/time";
import moment from "@/lib/moment";

import type {Bessel, EclipseInfo} from "../../eclipse-shared";
import {EclipseShell} from "../eclipse-shell";
import type {EclipseContext} from "../eclipse-shell";

const {sin, cos, PI} = Math;
const ESQ = 0.006694381; // eksentrisitas bumi kuadrat
const STEPS = 1000;

function timeAt(info: EclipseInfo, slider: number) {
  return info.p1 + ((info.p4 - info.p1) * slider) / STEPS;
}

function besselValues(info: EclipseInfo, b: Bessel): UniformValues {
  return {
    esq: ESQ,
    x: b.x,
    y: b.y,
    mu: b.μ - info.deltaT * 1.00273790935 * ((2 * PI) / 24 / 3600),
    sind: sin(b.d),
    cosd: cos(b.d),
    l1: b.l1,
    l2: b.l2,
    tanf1: b.tanF1,
    tanf2: b.tanF2,
  };
}

function EclipseMap({info, calc}: EclipseContext) {
  const mapRef = useRef<ShaderMapHandle>(null);
  const [slider, setSlider] = useState(STEPS / 2);
  const [scale, setScale] = useState(100);
  const [type, setType] = useState<MapType>("globe");
  const [rotation, setRotation] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [gif, setGif] = useState<{open: boolean; progress: number}>({open: false, progress: 0});
  const cancelRef = useRef(false);
  const bessel = useMemo(() => calc(timeAt(info, slider)), [calc, info, slider]);
  const values = useMemo(() => besselValues(info, bessel), [info, bessel]);
  const camera = rotation ? {lat: bessel.d, lon: bessel.μ} : undefined;

  /** Update peta secara sinkron untuk satu frame GIF. */
  function renderFrame(pos: number) {
    const b = calc(timeAt(info, pos));
    mapRef.current?.setValues(besselValues(info, b));
    if (rotation) {
      mapRef.current?.setCamera(b.d, b.μ);
    }
  }

  // Animasi play.
  useEffect(() => {
    if (!playing) {
      return;
    }
    const id = setInterval(() => setSlider((s) => Math.min(STEPS, s + 1)), 100);
    return () => clearInterval(id);
  }, [playing]);

  if (playing && slider >= STEPS) {
    setPlaying(false);
  }

  const t = timeAt(info, slider);
  const jde = info.JDE0 + (t - info.deltaT / 3600) / 24;
  const timeLabel = moment(jdToDate(jde)).utc().format("DD MMMM YYYY, HH:mm:ss [UT]");

  async function saveGif() {
    setPlaying(false);
    cancelRef.current = false;
    setGif({open: true, progress: 0});
    await mapRef.current?.downloadGIF(
      (progress) => {
        if (cancelRef.current) {
          return false;
        }
        renderFrame(STEPS * progress);
        setGif({open: true, progress: Math.floor(progress * 100)});
      },
      {duration: 30, fps: 10, filename: `solar-eclipse-${info.date}.gif`},
    );
    setGif({open: false, progress: 0});
    mapRef.current?.setValues(values);
    if (camera) {
      mapRef.current?.setCamera(camera.lat, camera.lon);
    }
  }

  return (
    <Panel
      title={timeLabel}
      tools={
        <Button size="sm" variant="secondary" onPress={saveGif}>
          <ArrowDownToLine />
          Simpan GIF
        </Button>
      }
    >
      <div className="mb-3 flex items-center gap-2">
        <Button
          isIconOnly
          aria-label={playing ? "Berhenti" : "Putar"}
          size="sm"
          variant="secondary"
          onPress={() => {
            if (!playing && slider >= STEPS) {
              setSlider(0);
            }
            setPlaying(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
        </Button>
        <input
          aria-label="Waktu"
          className="w-full accent-accent"
          max={STEPS}
          min={0}
          type="range"
          value={slider}
          onChange={(e) => setSlider(Number(e.target.value))}
        />
      </div>
      <div className="mb-4 grid items-end gap-3 sm:grid-cols-3">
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
        <SelectField
          label="Proyeksi"
          options={[
            {id: "globe", label: "Globe"},
            {id: "mer", label: "Mercator"},
            {id: "ae", label: "Azimuthal Equidistant"},
          ]}
          value={type}
          onChange={setType}
        />
        {type === "globe" && <CheckboxField isSelected={rotation} label="Rotasi mengikuti bayangan" onChange={setRotation} />}
      </div>

      <div className={type === "mer" ? "" : "mx-auto max-w-3xl"}>
        <ShaderMap
          ref={mapRef}
          camera={camera}
          enableRotate={!rotation}
          fragmentShader={SOLAR_ECLIPSE_FRAGMENT_SHADER}
          scale={scale}
          type={type}
          values={values}
        />
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
        <li className="flex items-center gap-2">
          <span className="inline-block size-3 rounded-sm bg-black" /> Umbra (total)
        </li>
        <li className="flex items-center gap-2">
          <span className="inline-block size-3 rounded-sm bg-[rgb(255,0,0)]" /> Antumbra (cincin)
        </li>
        <li>Lebih gelap: penumbra (sebagian) · Gelap: malam</li>
      </ul>

      <Modal.Backdrop isDismissable={false} isOpen={gif.open} onOpenChange={(open) => !open && (cancelRef.current = true)}>
        <Modal.Container size="sm">
          <Modal.Dialog>
            <Modal.Header>
              <Modal.Heading>Membuat GIF</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <ProgressBar aria-label="Progres GIF" value={gif.progress}>
                <Label>{gif.progress}% selesai</Label>
                <ProgressBar.Track>
                  <ProgressBar.Fill />
                </ProgressBar.Track>
              </ProgressBar>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onPress={() => (cancelRef.current = true)}>
                Batal
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Panel>
  );
}

export function EclipseMapView() {
  return <EclipseShell tab="map">{(ctx) => <EclipseMap {...ctx} />}</EclipseShell>;
}
