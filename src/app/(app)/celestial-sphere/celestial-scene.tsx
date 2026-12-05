"use client";

import {useEffect, useImperativeHandle, useRef} from "react";
import type {Ref} from "react";
import * as THREE from "three";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";

import {BODY_LABEL, eclToEq, eqToHor, formatDeg, formatHa, formatHm} from "@/lib/celestial";
import type {BodyId, SphereMode, SphereState} from "@/lib/celestial";

import type {Toggles} from "./sphere-options";

export type SceneOptions = {
  mode: SphereMode;
  lat: number;
  lon: number;
  /** Koordinat ekuator: asensiorekta ("ra") atau sudut jam ("ha"). */
  eqCoord: "ra" | "ha";
  /** Format sudut jam B+/T− (±12j). */
  haSigned: boolean;
  labels: Toggles;
  lines: Toggles;
  /** Objek yang diberi busur bila Matahari & Bulan tampil bersama. */
  arcBody: BodyId;
  earth: boolean;
  /** Jari-jari bola bumi relatif bola langit. */
  earthSize: number;
  observer: boolean;
};

export type SphereView = "standard" | "south" | "east" | "north" | "west" | "top";

export const VIEW_LABELS: Record<SphereView, string> = {
  standard: "Standar",
  south: "Dari Selatan",
  east: "Dari Timur",
  north: "Dari Utara",
  west: "Dari Barat",
  top: "Dari Atas (Zenit)",
};

export type CelestialSceneHandle = {
  setView: (view: SphereView) => void;
  downloadPNG: (filename: string) => void;
};

const C = {
  grid: 0x334155,
  horizon: 0x22c55e,
  equator: 0x38bdf8,
  ecliptic: 0xf59e0b,
  meridian: 0x94a3b8,
  arcA: 0xf97316,
  arcB: 0xf43f5e,
  arcC: 0xe879f9,
  axis: 0xe2e8f0,
  text: "#e2e8f0",
};
const BODY_COLOR: Record<BodyId, number> = {star: 0xfde68a, sun: 0xfacc15, moon: 0xcbd5e1};
const R = 1;
const RAD = Math.PI / 180;

/** Horizon (Az dari utara ke timur, h) → vektor: timur +X, zenit +Y, utara −Z. */
function hv(az: number, alt: number, r = R) {
  const A = az * RAD, h = alt * RAD;
  return new THREE.Vector3(r * Math.sin(A) * Math.cos(h), r * Math.sin(h), -r * Math.cos(A) * Math.cos(h));
}

function range(from: number, to: number, steps = 96) {
  return Array.from({length: steps + 1}, (_, i) => from + ((to - from) * i) / steps);
}

const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;

type Builder = ReturnType<typeof builder>;

function builder(group: THREE.Group, labelCache: Map<string, THREE.Texture>, labelOn: Toggles) {
  const line = (pts: THREE.Vector3[], color: number, opts: {dashed?: boolean; opacity?: number} = {}) => {
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = opts.dashed
      ? new THREE.LineDashedMaterial({color, dashSize: 0.025, gapSize: 0.02, transparent: true, opacity: opts.opacity ?? 0.9})
      : new THREE.LineBasicMaterial({color, transparent: true, opacity: opts.opacity ?? 1});
    const l = new THREE.Line(geo, mat);
    if (opts.dashed) {
      l.computeLineDistances();
    }
    group.add(l);
  };
  /** Busur tebal (tabung) untuk besaran koordinat. */
  const arc = (pts: THREE.Vector3[], color: number) => {
    if (pts.length < 2 || pts[0]!.distanceTo(pts.at(-1)!) < 1e-4) {
      return;
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(8, pts.length), 0.008, 6), new THREE.MeshBasicMaterial({color})));
  };
  /** Arsir (kipas) dari titik pusat ke busur. */
  const fan = (pts: THREE.Vector3[], color: number, opacity = 0.28, center = new THREE.Vector3()) => {
    if (pts.length < 2) {
      return;
    }
    const pos: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      pos.push(center.x, center.y, center.z, pts[i]!.x, pts[i]!.y, pts[i]!.z, pts[i + 1]!.x, pts[i + 1]!.y, pts[i + 1]!.z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide}));
    group.add(m);
  };
  const dot = (pos: THREE.Vector3, color: number, size = 0.02, opacity = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(size, 16, 12), new THREE.MeshBasicMaterial({color, transparent: opacity < 1, opacity}));
    m.position.copy(pos);
    group.add(m);
  };
  const label = (key: string, text: string, pos: THREE.Vector3, color = C.text, scale = 1) => {
    if (!labelOn[key]) {
      return;
    }
    const cacheKey = `${text}|${color}`;
    let tex = labelCache.get(cacheKey);
    if (!tex) {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      const font = "600 44px system-ui, sans-serif";
      ctx.font = font;
      const w = Math.ceil(ctx.measureText(text).width) + 16;
      canvas.width = w;
      canvas.height = 60;
      ctx.font = font;
      ctx.textBaseline = "middle";
      ctx.lineWidth = 8;
      ctx.strokeStyle = "rgba(2,6,23,0.85)";
      ctx.strokeText(text, 8, 31);
      ctx.fillStyle = color;
      ctx.fillText(text, 8, 31);
      tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      labelCache.set(cacheKey, tex);
    }
    const img = tex.image as HTMLCanvasElement;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, depthTest: false, transparent: true}));
    const h = 0.075 * scale;
    sprite.scale.set((h * img.width) / img.height, h, 1);
    sprite.position.copy(pos);
    sprite.renderOrder = 10;
    group.add(sprite);
  };
  return {line, arc, fan, dot, label};
}

function build(b: Builder, state: SphereState, o: SceneOptions) {
  const {lat, lines: L} = o;
  const {lst, eps} = state;
  /** Sudut jam & deklinasi → vektor. */
  const hd = (ha: number, dec: number, r = R) => {
    const p = eqToHor(ha, dec, lat);
    return hv(p.az, p.alt, r);
  };
  const rd = (ra: number, dec: number, r = R) => hd(lst - ra, dec, r);
  const ec = (lam: number, bet: number, r = R) => {
    const q = eclToEq(lam, bet, eps);
    return rd(q.ra, q.dec, r);
  };
  const mid = (pts: THREE.Vector3[], r = 1.1) => pts[Math.floor(pts.length / 2)]!.clone().setLength(r);
  const up = (v: THREE.Vector3, dy = 0.05) => v.add(new THREE.Vector3(0, dy, 0));
  // Busur hanya untuk satu objek bila Matahari & Bulan tampil bersama.
  const withArcs = state.bodies.filter((x) => state.bodies.length === 1 || x.id === o.arcBody);

  // Garis derajat mengikuti kerangka koordinat aktif.
  if (L.grid) {
    for (let k = -60; k <= 60; k += 30) {
      b.line(range(0, 360).map((t) => (o.mode === "horizon" ? hv(t, k) : o.mode === "equator" ? hd(t, k) : ec(t, k))), C.grid, {opacity: 0.55});
    }
    for (let k = 0; k < 360; k += 30) {
      b.line(range(-90, 90, 48).map((t) => (o.mode === "horizon" ? hv(k, t) : o.mode === "equator" ? hd(k, t) : ec(k, t))), C.grid, {opacity: 0.55});
    }
  }

  // Horizon, arah mata angin, zenit–nadir, meridian.
  if (L.horizonCircle) {
    b.line(range(0, 360, 128).map((t) => hv(t, 0)), C.horizon);
  }
  (
    [
      ["U", 0],
      ["T", 90],
      ["S", 180],
      ["B", 270],
    ] as const
  ).forEach(([t, az]) => b.label("compass", t, hv(az, 0, 1.12), "#ffffff", 1.2));
  b.label("horizonPlane", "Bidang Horizon", hv(235, 0, 0.75), hex(C.horizon), 0.75);
  if (L.northSouth) {
    b.line([hv(0, 0, 1.06), hv(180, 0, 1.06)], C.axis, {dashed: true, opacity: 0.55});
  }
  if (L.eastWest) {
    b.line([hv(90, 0, 1.06), hv(270, 0, 1.06)], C.axis, {dashed: true, opacity: 0.55});
  }
  if (L.zenithNadir) {
    b.line([hv(0, 90, 1.08), hv(0, -90, 1.08)], C.axis, {dashed: true, opacity: 0.55});
  }
  b.label("zenith", "Zenit", hv(0, 90, 1.14));
  b.label("zenith", "Nadir", hv(0, -90, 1.14), "#94a3b8");
  if (L.meridian) {
    b.line(range(-90, 270, 128).map((t) => (t <= 90 ? hv(0, t) : hv(180, 180 - t))), C.meridian, {opacity: 0.55});
  }
  b.label("meridian", "Meridian", hv(20, 62, 1.04), "#cbd5e1", 0.8);

  if (o.mode === "horizon") {
    for (const body of withArcs) {
      const positions: {az: number; alt: number; geo: boolean}[] = [];
      if (L.topo) {
        positions.push({az: body.az, alt: body.alt, geo: false});
      }
      if (L.geo && body.id !== "star") {
        positions.push({az: body.azGeo, alt: body.altGeo, geo: true});
      }
      for (const p of positions) {
        const color = BODY_COLOR[body.id];
        const tag = p.geo ? " (geo)" : "";
        if (L.verticalCircle) {
          b.line(range(-90, 90).map((t) => hv(p.az, t)), color, {dashed: true, opacity: 0.45});
        }
        if (L.almucantar) {
          b.line(range(0, 360).map((t) => hv(t, p.alt)), color, {dashed: true, opacity: 0.3});
        }
        const azArc = range(0, p.az, 64).map((t) => hv(t, 0));
        const altArc = range(0, p.alt, 32).map((t) => hv(p.az, t));
        if (L.shade && !p.geo) {
          b.fan(azArc, C.arcA, 0.3);
          b.fan(altArc, C.arcB, 0.3);
        }
        if (L.azArc) {
          b.arc(azArc, p.geo ? 0xfdba74 : C.arcA);
          b.label("azValue", `az = ${formatDeg(p.az)}${tag}`, mid(azArc, 1.2), hex(C.arcA));
        }
        if (L.altArc) {
          b.arc(altArc, p.geo ? 0xfda4af : C.arcB);
          b.label("altValue", `alt = ${formatDeg(p.alt)}${tag}`, up(mid(altArc, 0.9), 0.04), hex(C.arcB));
        }
        if (L.sight) {
          b.line([new THREE.Vector3(), hv(p.az, 0)], C.arcA, {dashed: true, opacity: 0.8});
          b.line([new THREE.Vector3(), hv(p.az, p.alt)], C.arcB, {dashed: true, opacity: 0.8});
        }
        if (p.geo) {
          b.dot(hv(p.az, p.alt), color, 0.025, 0.55);
        }
      }
    }
  }

  if (o.mode === "equator" || o.mode === "ecliptic") {
    const ncp = hd(0, 90);
    if (L.poleAxis) {
      b.line([ncp.clone().multiplyScalar(-1.25), ncp.clone().multiplyScalar(1.25)], C.equator, {dashed: true, opacity: 0.8});
    }
    b.label("poles", "KLU", ncp.clone().multiplyScalar(1.32), hex(C.equator));
    b.label("poles", "KLS", ncp.clone().multiplyScalar(-1.32), hex(C.equator));
    if (L.equator) {
      b.line(range(0, 360, 128).map((t) => hd(t, 0)), C.equator, {opacity: o.mode === "equator" ? 1 : 0.6});
    }
    b.label("equator", "Ekuator Langit", hd(lst - 315, 0, 1.08), hex(C.equator), 0.75);
    if (L.hourLines) {
      for (let k = 0; k < 24; k += 2) {
        b.line(range(-90, 90, 48).map((t) => (o.eqCoord === "ha" && o.mode === "equator" ? hd(k * 15, t) : rd(k * 15, t))), C.equator, {opacity: 0.25});
      }
    }
    for (let k = 0; k < 24; k += 2) {
      const text = o.mode === "equator" && o.eqCoord === "ha" ? formatHa(k * 15, o.haSigned).replace("j00m", "j") : `${k}j`;
      const pos = o.mode === "equator" && o.eqCoord === "ha" ? hd(k * 15, 0, 1.06) : rd(k * 15, 0, 1.06);
      b.label("hours", text, pos, "#7dd3fc", 0.6);
    }
    if (L.ariesPoint) {
      b.dot(rd(0, 0), C.ecliptic, 0.018);
    }
    b.label("aries", "γ (Aries)", up(rd(0, 0, 1.1)), hex(C.ecliptic), 0.9);
  }

  if (o.mode === "equator") {
    for (const body of withArcs) {
      const color = BODY_COLOR[body.id];
      if (L.decCircle) {
        b.line(range(-90, 90).map((t) => hd(body.ha, t)), color, {dashed: true, opacity: 0.5});
      }
      if (L.dailyCircle) {
        b.line(range(0, 360).map((t) => hd(t, body.dec)), color, {dashed: true, opacity: 0.35});
      }
      const isRa = o.eqCoord === "ra";
      const end = isRa ? body.ra : o.haSigned && body.ha > 180 ? body.ha - 360 : body.ha;
      const a = range(0, end, 64).map((t) => (isRa ? rd(t, 0) : hd(t, 0)));
      const d = range(0, body.dec, 32).map((t) => hd(body.ha, t));
      // Arsir hanya untuk deklinasi: kipas α/H bisa menutupi setengah bola.
      if (L.shade) {
        b.fan(d, C.arcB, 0.3);
      }
      if (L.raArc) {
        b.arc(a, C.arcA);
        b.label("raValue", isRa ? `α = ${formatHm(body.ra / 15)}` : `H = ${formatHa(body.ha, o.haSigned)}`, mid(a, 1.2), hex(C.arcA));
      }
      if (L.decArc) {
        b.arc(d, C.arcB);
        b.label("decValue", `δ = ${formatDeg(body.dec)}`, up(mid(d, 0.92), 0.04), hex(C.arcB));
      }
    }
  }

  if (o.mode === "ecliptic") {
    const eclPts = range(0, 360, 128).map((t) => ec(t, 0));
    if (L.ecliptic) {
      b.line(eclPts, C.ecliptic);
    }
    if (L.eclPlane) {
      b.fan(eclPts, C.ecliptic, 0.1);
    }
    b.label("ecliptic", "Ekliptika", ec(225, 0, 1.08), hex(C.ecliptic), 0.8);
    const nep = ec(0, 90);
    if (L.eclPoleAxis) {
      b.line([nep.clone().multiplyScalar(-1.25), nep.clone().multiplyScalar(1.25)], C.ecliptic, {dashed: true, opacity: 0.8});
    }
    b.label("eclPoles", "KEU", nep.clone().multiplyScalar(1.32), hex(C.ecliptic));
    b.label("eclPoles", "KES", nep.clone().multiplyScalar(-1.32), hex(C.ecliptic));
    (
      [
        ["Ekuinoks Mar (0°)", 0],
        ["Solstis Jun (90°)", 90],
        ["Ekuinoks Sep (180°)", 180],
        ["Solstis Des (270°)", 270],
      ] as const
    ).forEach(([t, lam]) => {
      if (L.equinoxPoints) {
        b.dot(ec(lam, 0), C.ecliptic, 0.016);
      }
      if (lam !== 0) {
        b.label("equinox", t, up(ec(lam, 0, 1.1), -0.06), hex(C.ecliptic), 0.7);
      }
    });
    for (let k = 30; k < 360; k += 30) {
      if (k % 90) {
        b.label("eclDegrees", `${k}°`, ec(k, 0, 1.06), "#fcd34d", 0.55);
      }
    }
    // Kemiringan ε di titik solstis Juni (α = 6j).
    const e = range(0, eps, 24).map((t) => rd(90, t));
    if (L.obliquityArc) {
      b.arc(e, C.arcC);
    }
    b.label("obliquity", `ε = ${formatDeg(eps, 2)}`, mid(e, 1.18), hex(C.arcC));
    for (const body of withArcs) {
      const color = BODY_COLOR[body.id];
      if (L.lonCircle) {
        b.line(range(-90, 90).map((t) => ec(body.lambda, t)), color, {dashed: true, opacity: 0.5});
      }
      if (L.latCircle) {
        b.line(range(0, 360).map((t) => ec(t, body.beta)), color, {dashed: true, opacity: 0.3});
      }
      const l = range(0, body.lambda, 64).map((t) => ec(t, 0));
      const be = range(0, body.beta, 24).map((t) => ec(body.lambda, t));
      if (L.shade) {
        b.fan(be, C.arcB, 0.3);
      }
      if (L.lambdaArc) {
        b.arc(l, C.arcA);
        b.label("lambdaValue", `λ = ${formatDeg(body.lambda)}`, mid(l, 1.2), hex(C.arcA));
      }
      if (L.betaArc) {
        b.arc(be, C.arcB);
      }
      if (Math.abs(body.beta) > 0.5) {
        b.label("betaValue", `β = ${formatDeg(body.beta)}`, up(mid(be, 1.08)), hex(C.arcB));
      }
    }
  }

  // Objek: di mode horizon pada posisi toposentris, di mode lain geosentris (sesuai α, δ, λ, β).
  for (const body of state.bodies) {
    const geo = o.mode !== "horizon" || (!L.topo && L.geo);
    const p = geo ? hv(body.azGeo, body.altGeo) : hv(body.az, body.alt);
    if (L.sight && o.mode !== "horizon") {
      b.line([new THREE.Vector3(), p], BODY_COLOR[body.id], {opacity: 0.6});
    }
    b.dot(p, BODY_COLOR[body.id], body.id === "star" ? 0.022 : body.id === "sun" ? 0.04 : 0.035);
    b.label("body", BODY_LABEL[body.id], up(p.clone().setLength(1.1), -0.08), hex(BODY_COLOR[body.id]), 1);
  }
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    const o = obj as THREE.Mesh;
    o.geometry?.dispose();
    const mat = o.material as THREE.Material | THREE.Material[] | undefined;
    (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((m) => m.dispose());
  });
  group.clear();
}

const VIEWS: Record<SphereView, THREE.Vector3> = {
  // Dari timur agak ke atas: S di kiri, U di kanan (seperti PERSIS Times).
  standard: new THREE.Vector3(3.55, 1.25, 0.55),
  south: new THREE.Vector3(0, 0.35, 3.8),
  east: new THREE.Vector3(3.8, 0.35, 0),
  north: new THREE.Vector3(0, 0.35, -3.8),
  west: new THREE.Vector3(-3.8, 0.35, 0),
  top: new THREE.Vector3(0, 3.8, 0.001),
};

/** Orientasi bola bumi: kutub utara bumi → KLU, titik pengamat (lat, lon) → zenit. */
function earthQuaternion(lat: number, lon: number) {
  const f = lat * RAD, l = lon * RAD;
  // Sistem lokal SphereGeometry + tekstur equirectangular: kutub +Y, bujur L ke arah (cos L, 0, −sin L).
  const nL = new THREE.Vector3(0, 1, 0);
  const oL = new THREE.Vector3(Math.cos(f) * Math.cos(l), Math.sin(f), -Math.cos(f) * Math.sin(l));
  const nW = hv(0, lat);
  const oW = new THREE.Vector3(0, 1, 0);
  const basis = (n: THREE.Vector3, p: THREE.Vector3, fallback: THREE.Vector3) => {
    let e2 = p.clone().sub(n.clone().multiplyScalar(p.dot(n)));
    if (e2.lengthSq() < 1e-8) {
      e2 = fallback.clone();
    }
    e2.normalize();
    const e3 = n.clone().cross(e2);
    return new THREE.Matrix4().makeBasis(n, e2, e3);
  };
  // Di kutub, arah bujur pengamat dipetakan ke arah selatan/utara horizon.
  const mL = basis(nL, oL, new THREE.Vector3(Math.cos(l), 0, -Math.sin(l)));
  const mW = basis(nW, oW, lat >= 0 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 0, -1));
  return new THREE.Quaternion().setFromRotationMatrix(mW.multiply(mL.transpose()));
}

function observerFigure() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({color: 0xf43f5e});
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.075, 12), mat);
  body.position.y = 0.0375;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), mat);
  head.position.y = 0.092;
  g.add(body, head);
  return g;
}

type Scene3 = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  group: THREE.Group;
  ground: THREE.Mesh;
  earth: THREE.Group;
  earthEquator: THREE.Line;
  observer: THREE.Group;
  labels: Map<string, THREE.Texture>;
  /** Minta satu frame (render sesuai permintaan, bukan loop 60 fps terus-menerus). */
  request: () => void;
};

export function CelestialScene({state, options, ref}: {state: SphereState; options: SceneOptions; ref?: Ref<CelestialSceneHandle>}) {
  const box = useRef<HTMLDivElement>(null);
  const s = useRef<Scene3 | null>(null);

  useEffect(() => {
    const el = box.current!;
    // Tanpa preserveDrawingBuffer: unduh PNG me-render ulang tepat sebelum toDataURL.
    const renderer = new THREE.WebGLRenderer({antialias: true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x0b1120);
    el.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 50);
    camera.position.copy(VIEWS.standard);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.minDistance = 1.4;
    controls.maxDistance = 8;
    controls.enablePan = false;

    // Bola langit transparan & bidang horizon.
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(R, 48, 32),
      new THREE.MeshBasicMaterial({color: 0x334155, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide}),
    );
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(R, 96),
      new THREE.MeshBasicMaterial({color: 0x22c55e, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide}),
    );
    ground.rotation.x = -Math.PI / 2;

    // Bola bumi bertekstur + ekuator bumi.
    const earth = new THREE.Group();
    const tex = new THREE.TextureLoader().load("/images/earth_1600.jpg", () => request());
    tex.colorSpace = THREE.SRGBColorSpace;
    earth.add(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshBasicMaterial({map: tex})));
    const earthEquator = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(range(0, 360, 96).map((t) => new THREE.Vector3(Math.cos(t * RAD) * 1.01, 0, Math.sin(t * RAD) * 1.01))),
      new THREE.LineBasicMaterial({color: 0xfacc15}),
    );
    earth.add(earthEquator);
    const observer = observerFigure();
    const group = new THREE.Group();
    scene.add(sphere, ground, earth, observer, group);
    // Render sesuai permintaan: frame baru hanya saat kamera bergerak (termasuk sisa damping), scene
    // dibangun ulang, tekstur selesai dimuat, atau ukuran berubah. Hemat CPU/GPU & baterai saat diam.
    let raf = 0;
    const frame = () => {
      raf = 0;
      const moving = controls.update();
      renderer.render(scene, camera);
      if (moving) {
        request();
      }
    };
    function request() {
      if (!raf) {
        raf = requestAnimationFrame(frame);
      }
    }
    controls.addEventListener("change", request);
    s.current = {renderer, scene, camera, controls, group, ground, earth, earthEquator, observer, labels: new Map(), request};

    const resize = () => {
      const w = el.clientWidth;
      const h = Math.max(320, Math.min(620, Math.round(w * 0.82)));
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      request();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      controls.removeEventListener("change", request);
      ro.disconnect();
      disposeGroup(group);
      disposeGroup(earth);
      disposeGroup(observer);
      tex.dispose();
      [sphere, ground].forEach((m) => {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      });
      s.current?.labels.forEach((t) => t.dispose());
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      s.current = null;
    };
  }, []);

  useEffect(() => {
    const st = s.current;
    if (!st) {
      return;
    }
    disposeGroup(st.group);
    build(builder(st.group, st.labels, options.labels), state, options);
    st.ground.visible = !!options.lines.horizonPlane;
    st.earth.visible = options.earth;
    st.earth.scale.setScalar(options.earthSize);
    st.earth.quaternion.copy(earthQuaternion(options.lat, options.lon));
    st.earthEquator.visible = !!options.lines.earthEquator;
    st.observer.visible = options.observer;
    st.observer.position.y = options.earth ? options.earthSize : 0;
    st.request();
  }, [state, options]);

  useImperativeHandle(ref, () => ({
    setView(view) {
      const st = s.current;
      if (st) {
        st.camera.position.copy(VIEWS[view]);
        st.controls.target.set(0, 0, 0);
        st.controls.update();
        st.request();
      }
    },
    downloadPNG(filename) {
      const st = s.current;
      if (!st) {
        return;
      }
      st.renderer.render(st.scene, st.camera);
      const a = document.createElement("a");
      a.href = st.renderer.domElement.toDataURL("image/png");
      a.download = filename;
      a.click();
    },
  }));

  return <div ref={box} className="w-full cursor-grab overflow-hidden active:cursor-grabbing" />;
}

