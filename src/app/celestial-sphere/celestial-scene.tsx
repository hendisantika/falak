"use client";

import {useEffect, useImperativeHandle, useRef} from "react";
import type {Ref} from "react";
import * as THREE from "three";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";

import {BODY_LABEL, eclToEq, eqToHor, formatDeg} from "@/lib/celestial";
import type {BodyId, SphereMode, SphereState} from "@/lib/celestial";

export type SceneOptions = {
  mode: SphereMode;
  lat: number;
  /** Koordinat ekuator: asensiorekta ("ra") atau sudut jam ("ha"). */
  eqCoord: "ra" | "ha";
  /** Format sudut jam B+/T− (±12j). */
  haSigned: boolean;
  labels: boolean;
  grid: boolean;
};

export type CelestialSceneHandle = {
  resetView: (view?: "3d" | "top" | "south") => void;
  downloadPNG: (filename: string) => void;
};

const C = {
  grid: 0x334155,
  horizon: 0x22c55e,
  equator: 0x38bdf8,
  ecliptic: 0xf59e0b,
  meridian: 0x94a3b8,
  arcA: 0xf97316,
  arcB: 0x22d3ee,
  arcC: 0xe879f9,
  text: "#e2e8f0",
};
const BODY_COLOR: Record<BodyId, number> = {star: 0xffffff, sun: 0xfacc15, moon: 0xcbd5e1};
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

type Builder = ReturnType<typeof builder>;

function builder(group: THREE.Group, labelCache: Map<string, THREE.Texture>, showLabels: boolean) {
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
    return l;
  };
  /** Busur tebal (tabung) untuk besaran koordinat. */
  const arc = (pts: THREE.Vector3[], color: number) => {
    if (pts.length < 2) {
      return;
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(8, pts.length), 0.008, 6), new THREE.MeshBasicMaterial({color}));
    group.add(mesh);
  };
  const dot = (pos: THREE.Vector3, color: number, size = 0.02) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(size, 16, 12), new THREE.MeshBasicMaterial({color}));
    m.position.copy(pos);
    group.add(m);
    return m;
  };
  const label = (text: string, pos: THREE.Vector3, color = C.text, scale = 1) => {
    if (!showLabels) {
      return;
    }
    const key = `${text}|${color}`;
    let tex = labelCache.get(key);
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
      labelCache.set(key, tex);
    }
    const img = tex.image as HTMLCanvasElement;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, depthTest: false, transparent: true}));
    const h = 0.085 * scale;
    sprite.scale.set((h * img.width) / img.height, h, 1);
    sprite.position.copy(pos);
    sprite.renderOrder = 10;
    group.add(sprite);
  };
  return {line, arc, dot, label};
}

const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;

function build(b: Builder, state: SphereState, o: SceneOptions) {
  const {lat} = o;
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

  // Grid bola mengikuti kerangka koordinat aktif.
  if (o.grid) {
    for (let k = -60; k <= 60; k += 30) {
      const pts = range(0, 360).map((t) => (o.mode === "horizon" ? hv(t, k) : o.mode === "equator" ? hd(t, k) : ec(t, k)));
      b.line(pts, C.grid, {opacity: 0.55});
    }
    for (let k = 0; k < 360; k += 30) {
      const pts = range(-90, 90, 48).map((t) => (o.mode === "horizon" ? hv(k, t) : o.mode === "equator" ? hd(k, t) : ec(k, t)));
      b.line(pts, C.grid, {opacity: 0.55});
    }
  }

  // Bidang & lingkaran horizon, arah mata angin.
  b.line(range(0, 360, 128).map((t) => hv(t, 0)), C.horizon);
  [
    ["U", 0],
    ["T", 90],
    ["S", 180],
    ["B", 270],
  ].forEach(([t, az]) => b.label(t as string, hv(az as number, 0, 1.12), hex(C.horizon), 1.2));
  b.dot(hv(0, 90), C.meridian, 0.012);
  b.label("Zenit", hv(0, 90, 1.1));
  b.label("Nadir", hv(0, -90, 1.1), "#94a3b8");
  // Meridian langit (utara–zenit–selatan).
  b.line(range(-90, 270, 128).map((t) => (t <= 90 ? hv(0, t) : hv(180, 180 - t))), C.meridian, {dashed: true, opacity: 0.6});

  if (o.mode === "horizon") {
    for (const body of state.bodies) {
      // Lingkaran vertikal & almukantarat.
      b.line(range(-90, 90).map((t) => hv(body.az, t)), BODY_COLOR[body.id], {dashed: true, opacity: 0.5});
      b.line(range(0, 360).map((t) => hv(t, body.alt)), BODY_COLOR[body.id], {dashed: true, opacity: 0.35});
      const azArc = range(0, body.az, 64).map((t) => hv(t, 0));
      b.arc(azArc, C.arcA);
      b.label(`Az ${formatDeg(body.az)}`, mid(azArc, 1.18), hex(C.arcA));
      const altArc = range(0, body.alt, 32).map((t) => hv(body.az, t));
      b.arc(altArc, C.arcB);
      b.label(`h ${formatDeg(body.alt)}`, mid(altArc, 1.08).add(new THREE.Vector3(0, 0.05, 0)), hex(C.arcB));
    }
  }

  if (o.mode === "equator" || o.mode === "ecliptic") {
    const ncp = hd(0, 90);
    const eqOpacity = o.mode === "equator" ? 1 : 0.5;
    b.line([ncp.clone().multiplyScalar(-1.2), ncp.clone().multiplyScalar(1.2)], C.equator, {opacity: eqOpacity * 0.8});
    b.label("KLU", ncp.clone().multiplyScalar(1.28), hex(C.equator));
    b.label("KLS", ncp.clone().multiplyScalar(-1.28), hex(C.equator));
    b.line(range(0, 360, 128).map((t) => hd(t, 0)), C.equator, {opacity: eqOpacity});
    b.label("Ekuator langit", hd(lst - 315, 0, 1.08), hex(C.equator), 0.8);
  }

  if (o.mode === "equator") {
    // Angka jam di ekuator.
    for (let k = 0; k < 24; k += 2) {
      const text = o.eqCoord === "ra" ? `${k}j` : o.haSigned ? (k === 0 ? "0j" : k <= 12 ? `${k}j B` : `${24 - k}j T`) : `${k}j`;
      const pos = o.eqCoord === "ra" ? rd(k * 15, 0, 1.06) : hd(k * 15, 0, 1.06);
      b.label(text, pos, "#7dd3fc", 0.7);
    }
    b.dot(rd(0, 0), C.ecliptic, 0.018);
    b.label("γ", rd(0, 0, 1.1), hex(C.ecliptic), 1.3);
    for (const body of state.bodies) {
      // Lingkaran deklinasi & lingkaran edar harian.
      b.line(range(-90, 90).map((t) => hd(body.ha, t)), BODY_COLOR[body.id], {dashed: true, opacity: 0.5});
      b.line(range(0, 360).map((t) => hd(t, body.dec)), BODY_COLOR[body.id], {dashed: true, opacity: 0.35});
      if (o.eqCoord === "ra") {
        const a = range(0, body.ra, 64).map((t) => rd(t, 0));
        b.arc(a, C.arcA);
        b.label(`α ${(body.ra / 15).toFixed(2)}j`, mid(a, 1.17), hex(C.arcA));
      } else {
        const end = o.haSigned && body.ha > 180 ? body.ha - 360 : body.ha;
        const a = range(0, end, 64).map((t) => hd(t, 0));
        b.arc(a, C.arcA);
        b.label("H", mid(a, 1.17), hex(C.arcA));
      }
      const d = range(0, body.dec, 32).map((t) => hd(body.ha, t));
      b.arc(d, C.arcB);
      b.label(`δ ${formatDeg(body.dec)}`, mid(d, 1.08).add(new THREE.Vector3(0, 0.05, 0)), hex(C.arcB));
    }
  }

  if (o.mode === "ecliptic") {
    b.line(range(0, 360, 128).map((t) => ec(t, 0)), C.ecliptic);
    const nep = ec(0, 90);
    b.line([nep.clone().multiplyScalar(-1.2), nep.clone().multiplyScalar(1.2)], C.ecliptic, {opacity: 0.8});
    b.label("KEU", nep.clone().multiplyScalar(1.28), hex(C.ecliptic));
    b.label("KES", nep.clone().multiplyScalar(-1.28), hex(C.ecliptic));
    [
      ["γ Ekuinoks Mar", 0],
      ["Solstis Jun", 90],
      ["Ekuinoks Sep", 180],
      ["Solstis Des", 270],
    ].forEach(([t, lam]) => {
      b.dot(ec(lam as number, 0), C.ecliptic, 0.016);
      b.label(t as string, ec(lam as number, 0, 1.12), hex(C.ecliptic), 0.8);
    });
    // Kemiringan ε di titik solstis Juni (α = 6j).
    const e = range(0, eps, 24).map((t) => rd(90, t));
    b.arc(e, C.arcC);
    b.label(`ε ${formatDeg(eps, 2)}`, mid(e, 1.16), hex(C.arcC));
    for (const body of state.bodies) {
      b.line(range(-90, 90).map((t) => ec(body.lambda, t)), BODY_COLOR[body.id], {dashed: true, opacity: 0.5});
      const l = range(0, body.lambda, 64).map((t) => ec(t, 0));
      b.arc(l, C.arcA);
      b.label(`λ ${formatDeg(body.lambda)}`, mid(l, 1.17), hex(C.arcA));
      const be = range(0, body.beta, 24).map((t) => ec(body.lambda, t));
      b.arc(be, C.arcB);
      if (Math.abs(body.beta) > 0.5) {
        b.label(`β ${formatDeg(body.beta)}`, mid(be, 1.08).add(new THREE.Vector3(0, 0.05, 0)), hex(C.arcB));
      }
    }
  }

  // Objek & garis pandang dari pengamat.
  for (const body of state.bodies) {
    const p = hv(body.az, body.alt);
    b.line([new THREE.Vector3(), p], BODY_COLOR[body.id], {opacity: 0.6});
    b.dot(p, BODY_COLOR[body.id], body.id === "star" ? 0.022 : 0.04);
    b.label(BODY_LABEL[body.id], p.clone().setLength(1.1).add(new THREE.Vector3(0, 0.07, 0)), hex(BODY_COLOR[body.id]), 1.1);
  }
  // Pengamat.
  b.dot(new THREE.Vector3(), 0xf43f5e, 0.025);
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

const VIEWS = {
  "3d": new THREE.Vector3(2.1, 1.45, 2.95),
  top: new THREE.Vector3(0, 3.8, 0.001),
  south: new THREE.Vector3(0, 0.3, 3.8),
};

type Scene3 = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  group: THREE.Group;
  labels: Map<string, THREE.Texture>;
};

export function CelestialScene({state, options, ref}: {state: SphereState; options: SceneOptions; ref?: Ref<CelestialSceneHandle>}) {
  const box = useRef<HTMLDivElement>(null);
  const s = useRef<Scene3 | null>(null);

  useEffect(() => {
    const el = box.current!;
    const renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x0b1120);
    el.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.copy(VIEWS["3d"]);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.minDistance = 1.6;
    controls.maxDistance = 8;
    controls.enablePan = false;

    // Bola langit transparan & bidang horizon.
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(R, 48, 32),
      new THREE.MeshBasicMaterial({color: 0x1e3a8a, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide}),
    );
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(R, 96),
      new THREE.MeshBasicMaterial({color: 0x15803d, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide}),
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(sphere, ground);
    const group = new THREE.Group();
    scene.add(group);
    s.current = {renderer, scene, camera, controls, group, labels: new Map()};

    const resize = () => {
      const w = el.clientWidth;
      const h = Math.max(320, Math.min(600, Math.round(w * 0.72)));
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    let raf = 0;
    const loop = () => {
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      disposeGroup(group);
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
  }, [state, options]);

  useImperativeHandle(ref, () => ({
    resetView(view = "3d") {
      const st = s.current;
      if (st) {
        st.camera.position.copy(VIEWS[view]);
        st.controls.target.set(0, 0, 0);
        st.controls.update();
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

  return <div ref={box} className="w-full overflow-hidden rounded-xl" />;
}
