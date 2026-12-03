"use client";

import {FileText} from "@gravity-ui/icons";
import {Button} from "@heroui/react";
import {useEffect, useMemo, useRef, useState} from "react";

import {formatJd} from "@/app/(app)/solar-eclipse/eclipse-shared";
import {Panel} from "@/components/ui";
import {ephemeris} from "@/lib/ephemeris";
import {fileName} from "@/lib/export";
import {LUNAR_CONTACTS, LUNAR_KIND_LABELS, lunarKind} from "@/lib/lunar-eclipse";
import type {LunarContact, LunarEclipseGlobalResult} from "@/lib/lunar-eclipse";
import {downloadMapPdf} from "@/lib/map-pdf";
import {useSettings} from "@/lib/settings";

import {LunarShell} from "../lunar-shell";
import type {LunarContext} from "../lunar-shell";

const W = 1600;
const H = 800;
const SAMPLES = 40;
const D2R = Math.PI / 180;
const EARTH = "/images/earth_1600.jpg";

const CONTACT_COLORS: Record<LunarContact, string> = {
  p1: "#60a5fa",
  u1: "#34d399",
  u2: "#fbbf24",
  mx: "#ffffff",
  u3: "#fb923c",
  u4: "#f472b6",
  p4: "#a78bfa",
};

type MoonAt = {gha: number; dec: number};

/** GHA & deklinasi geosentris Bulan pada JD (UT). */
function moonAt(jdUT: number): MoonAt {
  const r = ephemeris("moon", jdUT, {lat: 0, lon: 0, height: 0}, "UT", "g");
  return {gha: r.gha, dec: r.dec};
}

const xOf = (lon: number) => ((lon + 180) / 360) * W;
const yOf = (lat: number) => ((90 - lat) / 180) * H;

/** Garis ufuk Bulan (tinggi geosentris 0°) pada satu saat: lintang sebagai fungsi bujur. */
function horizonLine(m: MoonAt): [number, number][] {
  const pts: [number, number][] = [];
  const tanDec = Math.tan(m.dec * D2R) || 1e-9;
  for (let lon = -180; lon <= 180; lon += 1) {
    const h = (m.gha + lon) * D2R;
    pts.push([lon, Math.atan(-Math.cos(h) / tanDec) / D2R]);
  }
  return pts;
}

function contactJd(r: LunarEclipseGlobalResult, key: LunarContact): number | null {
  const v = (r as unknown as Record<string, number | null | undefined>)[key];
  return typeof v === "number" ? v : null;
}

/** Gambar peta visibilitas ke kanvas. */
function draw(ctx: CanvasRenderingContext2D, img: HTMLImageElement, r: LunarEclipseGlobalResult, me: {lat: number; lon: number}) {
  ctx.drawImage(img, 0, 0, W, H);
  const data = ctx.getImageData(0, 0, W, H);
  const px = data.data;

  // Bulan pada SAMPLES titik waktu P1 → P4.
  const p1 = contactJd(r, "p1")!;
  const p4 = contactJd(r, "p4")!;
  const samples = Array.from({length: SAMPLES}, (_, i) => moonAt(p1 + ((p4 - p1) * i) / (SAMPLES - 1)));
  const sd = samples.map((m) => Math.sin(m.dec * D2R));
  const cd = samples.map((m) => Math.cos(m.dec * D2R));
  const cg = samples.map((m) => Math.cos(m.gha * D2R));
  const sg = samples.map((m) => Math.sin(m.gha * D2R));

  const cosLon = new Float64Array(W);
  const sinLon = new Float64Array(W);
  for (let x = 0; x < W; x++) {
    const lon = ((x + 0.5) / W) * 360 - 180;
    cosLon[x] = Math.cos(lon * D2R);
    sinLon[x] = Math.sin(lon * D2R);
  }

  for (let y = 0; y < H; y++) {
    const lat = 90 - ((y + 0.5) / H) * 180;
    const sp = Math.sin(lat * D2R);
    const cp = Math.cos(lat * D2R);
    for (let x = 0; x < W; x++) {
      let up = 0;
      for (let i = 0; i < SAMPLES; i++) {
        // cos(GHA + λ) = cosG·cosλ − sinG·sinλ
        const cosH = cg[i] * cosLon[x] - sg[i] * sinLon[x];
        if (sp * sd[i] + cp * cd[i] * cosH > 0) {
          up++;
        }
      }
      const f = up / SAMPLES;
      const k = (y * W + x) * 4;
      if (f === 0) {
        // Tidak terlihat: gelap kebiruan.
        px[k] = px[k] * 0.28 + 8;
        px[k + 1] = px[k + 1] * 0.28 + 10;
        px[k + 2] = px[k + 2] * 0.28 + 30;
      } else if (f < 1) {
        const s = 0.55 + 0.25 * f;
        px[k] *= s;
        px[k + 1] *= s;
        px[k + 2] *= s;
      }
    }
  }
  ctx.putImageData(data, 0, 0);

  // Graticule.
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1;
  for (let lon = -150; lon <= 150; lon += 30) {
    ctx.beginPath();
    ctx.moveTo(xOf(lon), 0);
    ctx.lineTo(xOf(lon), H);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    ctx.beginPath();
    ctx.moveTo(0, yOf(lat));
    ctx.lineTo(W, yOf(lat));
    ctx.stroke();
  }

  // Garis ufuk Bulan tiap kontak.
  ctx.lineWidth = 2.5;
  ctx.font = "bold 18px sans-serif";
  for (const c of LUNAR_CONTACTS) {
    const jd = contactJd(r, c.key);
    if (jd === null) {
      continue;
    }
    const line = horizonLine(moonAt(jd));
    ctx.strokeStyle = CONTACT_COLORS[c.key];
    ctx.setLineDash(c.key === "mx" ? [10, 6] : []);
    ctx.beginPath();
    line.forEach(([lon, lat], i) => (i ? ctx.lineTo(xOf(lon), yOf(lat)) : ctx.moveTo(xOf(lon), yOf(lat))));
    ctx.stroke();
    ctx.setLineDash([]);
    // Label di titik paling utara garis.
    const top = line.reduce((a, b) => (b[1] > a[1] ? b : a));
    ctx.fillStyle = CONTACT_COLORS[c.key];
    ctx.textAlign = "center";
    ctx.fillText(c.key.toUpperCase(), Math.min(W - 20, Math.max(20, xOf(top[0]))), Math.max(20, yOf(top[1]) - 8));
  }

  // Titik sublunar saat puncak (Bulan di zenit).
  const mx = contactJd(r, "mx");
  if (mx !== null) {
    const m = moonAt(mx);
    const lon = ((((-m.gha + 180) % 360) + 360) % 360) - 180;
    ctx.fillStyle = "#fef3c7";
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(xOf(lon), yOf(m.dec), 9, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }

  // Lokasi pengguna.
  ctx.fillStyle = "#ef4444";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(xOf(me.lon), yOf(me.lat), 7, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
}

const LEGEND = [
  {color: "#d9e6f5", label: "Seluruh gerhana terlihat"},
  {color: "#7d8a99", label: "Sebagian terlihat (Bulan terbit/terbenam)"},
  {color: "#141a36", label: "Tidak terlihat"},
  {color: "#fef3c7", label: "Bulan di zenit saat puncak"},
  {color: "#ef4444", label: "Lokasi Anda"},
];

function LunarMap({global: r, date}: LunarContext) {
  const {location} = useSettings();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const contacts = useMemo(() => LUNAR_CONTACTS.filter((c) => contactJd(r, c.key) !== null), [r]);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d", {willReadFrequently: true});
    if (!ctx) {
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) {
        return;
      }
      // Beri kesempatan browser menggambar status "memuat" sebelum menghitung.
      setTimeout(() => {
        if (!cancelled) {
          draw(ctx, img, r, location);
          setState("ready");
        }
      }, 0);
    };
    img.onerror = () => setState("error");
    img.src = EARTH;
    return () => {
      cancelled = true;
    };
  }, [r, location]);

  function savePdf() {
    if (!canvas.current) {
      return;
    }
    void downloadMapPdf({
      title: `Peta Gerhana Bulan ${date}`,
      subtitle: `${LUNAR_KIND_LABELS[lunarKind(r.jenis)]} - daerah visibilitas gerhana`,
      image: {url: canvas.current.toDataURL("image/jpeg", 0.9), width: W, height: H},
      legend: LEGEND,
      table: [
        ["Kontak", "Waktu (UT)"],
        ...contacts.map((c) => {
          const t = formatJd(contactJd(r, c.key));
          return [c.label, `${t.date.replace(/^\w+, /, "")} ${t.time}`];
        }),
      ],
      notes: [
        "Garis berwarna: tempat Bulan terbit/terbenam (di ufuk) pada tiap kontak. Di sebelah garis yang menghadap titik zenit, Bulan di atas ufuk.",
        "Dihitung dengan LunarEclipseService & MoonFunction (@persislabs/persis-times).",
      ],
      filename: `${fileName("peta-gerhana-bulan", date)}.pdf`,
    });
  }

  return (
    <Panel
      title="Peta Visibilitas Gerhana Bulan"
      tools={
        <Button isDisabled={state !== "ready"} size="sm" variant="secondary" onPress={savePdf}>
          <FileText />
          Unduh PDF
        </Button>
      }
    >
      <div className="relative overflow-hidden rounded-xl bg-malam">
        <canvas ref={canvas} aria-label={`Peta visibilitas gerhana Bulan ${date}`} className="block h-auto w-full" height={H} role="img" width={W} />
        {state !== "ready" && (
          <p className="absolute inset-0 grid place-items-center text-sm text-white/80">
            {state === "loading" ? "Menghitung peta..." : "Gambar peta gagal dimuat."}
          </p>
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
        {LEGEND.map((l) => (
          <li key={l.label} className="flex items-center gap-2">
            <span className="inline-block size-3 rounded-sm ring-1 ring-separator" style={{background: l.color}} />
            {l.label}
          </li>
        ))}
      </ul>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {contacts.map((c) => (
          <li key={c.key} className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5" style={{background: CONTACT_COLORS[c.key]}} />
            <span className="text-muted">
              {c.label} · {formatJd(contactJd(r, c.key)).time} UT
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">
        Garis berwarna menandai tempat Bulan berada di ufuk (terbit/terbenam) pada tiap kontak. Daerah terang melihat seluruh
        gerhana; daerah redup hanya sebagian, saat Bulan terbit (sisi barat) atau terbenam (sisi timur).
      </p>
    </Panel>
  );
}

export function LunarMapView() {
  return <LunarShell tab="map">{(ctx) => <LunarMap {...ctx} />}</LunarShell>;
}
