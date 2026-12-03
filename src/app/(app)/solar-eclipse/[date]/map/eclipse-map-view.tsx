"use client";

import {ArrowDownToLine, FileText, Pause, Play} from "@gravity-ui/icons";
import {Button, Label, Modal, ProgressBar} from "@heroui/react";
import {useEffect, useMemo, useRef, useState} from "react";

import {ShaderMap} from "@/components/shader-map";
import type {MapType, ShaderMapHandle, UniformValues} from "@/components/shader-map";
import {CheckboxField, Panel, SelectField} from "@/components/ui";
import {fileName} from "@/lib/export";
import {downloadMapPdf} from "@/lib/map-pdf";
import {SOLAR_ECLIPSE_FRAGMENT_SHADER} from "@/lib/astro/shaders";
import {jdToDate} from "@/lib/astro/time";
import {poly} from "@/lib/eclipse";
import type {SolarEclipseGlobalResult} from "@/lib/eclipse";
import moment from "@/lib/moment";

import {formatJd} from "../../eclipse-shared";
import {CONTACTS, contactJd} from "../eclipse-info-view";
import {EclipseShell} from "../eclipse-shell";
import type {EclipseContext} from "../eclipse-shell";

const {sin, cos, PI} = Math;
const ESQ = 0.006694381; // eksentrisitas bumi kuadrat
const STEPS = 1000;
const D2R = Math.PI / 180;

type Bessel = {x: number; y: number; d: number; mu: number; l1: number; l2: number};
type Besselian = NonNullable<SolarEclipseGlobalResult["besselian"]>;

/** JD (TD) pada posisi slider, dari P1 sampai P4. */
function timeAt(r: SolarEclipseGlobalResult, slider: number) {
  const p1 = r.p1TD!;
  const p4 = r.p4TD!;
  return p1 + ((p4 - p1) * slider) / STEPS;
}

/** Elemen Besselian (radian untuk d & μ) pada JD TD tertentu. */
function besselAt(b: Besselian, jdTD: number): Bessel {
  const t = (jdTD - b.jde!) * 24;
  return {
    x: poly(b.x, t),
    y: poly(b.y, t),
    d: poly(b.d, t) * D2R,
    mu: poly(b.mu, t) * D2R,
    l1: poly(b.l1, t),
    l2: poly(b.l2, t),
  };
}

function besselValues(b: Besselian, e: Bessel): UniformValues {
  return {
    esq: ESQ,
    x: e.x,
    y: e.y,
    // μ dikoreksi ΔT agar bujur ephemeris → bujur geografis.
    mu: e.mu - (b.deltaT ?? 0) * 1.00273790935 * ((2 * PI) / 24 / 3600),
    sind: sin(e.d),
    cosd: cos(e.d),
    l1: e.l1,
    l2: e.l2,
    tanf1: b.tanf1 ?? 0,
    tanf2: b.tanf2 ?? 0,
  };
}

function EclipseMap({global: r, date}: EclipseContext) {
  const b = r.besselian!;
  const mapRef = useRef<ShaderMapHandle>(null);
  const [slider, setSlider] = useState(STEPS / 2);
  const [scale, setScale] = useState(100);
  const [type, setType] = useState<MapType>("globe");
  const [rotation, setRotation] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [gif, setGif] = useState<{open: boolean; progress: number}>({open: false, progress: 0});
  const cancelRef = useRef(false);
  const bessel = useMemo(() => besselAt(b, timeAt(r, slider)), [b, r, slider]);
  const values = useMemo(() => besselValues(b, bessel), [b, bessel]);
  const camera = rotation ? {lat: bessel.d, lon: bessel.mu} : undefined;

  /** Update peta secara sinkron untuk satu frame GIF. */
  function renderFrame(pos: number) {
    const e = besselAt(b, timeAt(r, pos));
    mapRef.current?.setValues(besselValues(b, e));
    if (rotation) {
      mapRef.current?.setCamera(e.d, e.mu);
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

  // Waktu UT = TD − ΔT.
  const jde = timeAt(r, slider) - (b.deltaT ?? 0) / 86400;
  const timeLabel = moment(jdToDate(jde)).utc().format("DD MMMM YYYY, HH:mm:ss [UT]");

  const PROJECTION = {globe: "Globe", mer: "Mercator", ae: "Azimuthal Equidistant"} as const;

  function savePdf() {
    setPlaying(false);
    const image = mapRef.current?.snapshot();
    if (!image) {
      return;
    }
    const contacts = CONTACTS.filter((c) => contactJd(r, c.key, "UT") != null);
    void downloadMapPdf({
      title: `Peta Gerhana Matahari ${date}`,
      subtitle: `${r.jenis ?? ""} - kondisi pukul ${timeLabel} - proyeksi ${PROJECTION[type]}`,
      image,
      legend: [
        {color: "#000000", label: "Umbra (total)"},
        {color: "#ff0000", label: "Antumbra (cincin)"},
        {color: "#7a7a7a", label: "Penumbra (sebagian)"},
        {color: "#2a2a3a", label: "Malam"},
      ],
      table: [
        ["Kontak", "Waktu (UT)"],
        ...contacts.map((c) => {
          const t = formatJd(contactJd(r, c.key, "UT"));
          return [c.label, `${t.date.replace(/^\w+, /, "")} ${t.time}`];
        }),
      ],
      notes: ["Dihitung dengan SolarEclipseService (@persislabs/persis-times), sama dengan PERSIS Times."],
      filename: `${fileName("peta-gerhana-matahari", date)}.pdf`,
    });
  }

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
      {duration: 30, fps: 10, filename: `${fileName("gerhana-matahari", date)}.gif`},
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
        <>
          <Button size="sm" variant="secondary" onPress={savePdf}>
            <FileText />
            Unduh PDF
          </Button>
          <Button size="sm" variant="secondary" onPress={saveGif}>
            <ArrowDownToLine />
            Simpan GIF
          </Button>
        </>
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
