"use client";

import {useEffect, useImperativeHandle, useRef} from "react";
import type {Ref} from "react";
import * as THREE from "three";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";

import {generateGIF} from "@/lib/astro/gif-generator";
import {VERTEX_SHADER} from "@/lib/astro/shaders";

export type MapType = "mer" | "globe" | "ae";

/** Nilai uniform shader (data biasa, bukan objek three.js). */
export type UniformValues = Record<string, number | number[]>;

export type ShaderMapHandle = {
  /** Set nilai uniform dan render secara sinkron (dipakai per-frame saat membuat GIF). */
  setValues: (values: UniformValues) => void;
  /** Atur kamera globe secara sinkron (radian). */
  setCamera: (lat: number, lon: number, distance?: number) => void;
  downloadPNG: (filename: string) => void;
  /** Gambar peta saat ini (JPEG data URL) beserta ukurannya, mis. untuk PDF. */
  snapshot: () => {url: string; width: number; height: number} | null;
  downloadGIF: (
    onFrame: (progress: number) => boolean | void,
    options: {duration?: number; fps?: number; filename: string},
  ) => Promise<void>;
};

type SceneState = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  controls: OrbitControls;
  mesh: THREE.Mesh;
  models: Record<MapType, THREE.BufferGeometry>;
  uniforms: Record<string, THREE.IUniform>;
  animated: boolean;
};

const PADDING = {mer: 0.01, globe: 0.05, ae: 0.05};

function placeCamera(camera: THREE.Camera, lat: number, lon: number, distance?: number) {
  const r = distance || 4;
  camera.position.set(r * Math.cos(lat) * Math.cos(lon), r * Math.sin(lat), r * Math.cos(lat) * Math.sin(lon));
}

function applyValues(uniforms: Record<string, THREE.IUniform>, values: UniformValues) {
  for (const [key, value] of Object.entries(values)) {
    if (uniforms[key]) {
      uniforms[key].value = value;
    } else {
      uniforms[key] = {value};
    }
  }
}

function renderNow(st: SceneState) {
  st.renderer.render(st.scene, st.camera);
}

function download(href: string, filename: string) {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.click();
}

/** Peta bumi berbasis shader (three.js) — port dari HilalMap.vue & SeMap.vue. */
export function ShaderMap({
  ref,
  fragmentShader,
  values,
  type,
  scale = 100,
  enableRotate = true,
  camera,
  texture = "/images/earth_1600.jpg",
}: {
  ref?: Ref<ShaderMapHandle>;
  fragmentShader: string;
  values: UniformValues;
  type: MapType;
  /** Lebar peta, persen dari kontainer (10–100). */
  scale?: number;
  enableRotate?: boolean;
  /** Posisi kamera untuk mode globe (radian). */
  camera?: {lat: number; lon: number; distance?: number};
  texture?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<SceneState | null>(null);
  const latestRef = useRef({type, scale, enableRotate, values});
  useEffect(() => {
    latestRef.current = {type, scale, enableRotate, values};
  }, [type, scale, enableRotate, values]);

  // Inisialisasi scene (dibuat ulang hanya bila shader/tekstur berganti).
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    const latest = latestRef.current;
    const models: Record<MapType, THREE.BufferGeometry> = {
      globe: new THREE.SphereGeometry(1, 128, 64),
      mer: new THREE.PlaneGeometry(2, 2),
      ae: new THREE.CircleGeometry(1, 64),
    };
    const uniforms: Record<string, THREE.IUniform> = {
      txtr: {value: new THREE.TextureLoader().load(texture, () => renderNow(state))},
      isAe: {value: latest.type === "ae" ? 1 : 0},
    };
    applyValues(uniforms, latest.values);

    const material = new THREE.ShaderMaterial({uniforms, vertexShader: VERTEX_SHADER, fragmentShader});
    const pad = PADDING[latest.type];
    const cam = new THREE.OrthographicCamera(-1 - pad, 1 + pad, 1 + pad, -1 - pad, 0.1, 10);
    cam.position.set(0, 0, 4);
    const scene = new THREE.Scene();
    const renderer = new THREE.WebGLRenderer({preserveDrawingBuffer: true});
    renderer.setPixelRatio(window.devicePixelRatio);
    const mesh = new THREE.Mesh(models[latest.type], material);
    scene.add(mesh);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(cam, renderer.domElement);
    controls.rotateSpeed = 1.0;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableRotate = latest.enableRotate && latest.type === "globe";

    const state: SceneState = {renderer, scene, camera: cam, controls, mesh, models, uniforms, animated: true};
    stateRef.current = state;
    controls.addEventListener("change", () => renderNow(state));

    function resize() {
      const {scale: s, type: t} = latestRef.current;
      const width = Math.floor((container!.clientWidth * Math.min(100, Math.max(10, s))) / 100);
      renderer.setSize(width, t === "mer" ? width / 2 : width);
      renderNow(state);
    }

    let frame = 0;
    function animate() {
      frame = requestAnimationFrame(animate);
      controls.update();
      if (state.animated) {
        renderNow(state);
      }
    }
    animate();
    resize();

    const observer = new ResizeObserver(() => resize());
    observer.observe(container);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
      material.dispose();
      Object.values(models).forEach((m) => m.dispose());
      (uniforms.txtr.value as THREE.Texture).dispose();
      renderer.domElement.remove();
      stateRef.current = null;
    };
  }, [fragmentShader, texture]);

  // Nilai uniform.
  useEffect(() => {
    const st = stateRef.current;
    if (st) {
      applyValues(st.uniforms, values);
      renderNow(st);
    }
  }, [values]);

  // Tipe peta / skala / rotasi.
  useEffect(() => {
    const st = stateRef.current;
    const container = containerRef.current;
    if (!st || !container) {
      return;
    }
    st.mesh.geometry = st.models[type];
    st.uniforms.isAe.value = type === "ae" ? 1 : 0;
    st.controls.enableRotate = enableRotate && type === "globe";
    if (type !== "globe") {
      st.camera.position.set(0, 0, 4);
      st.controls.update();
    }
    const width = Math.floor((container.clientWidth * Math.min(100, Math.max(10, scale))) / 100);
    st.renderer.setSize(width, type === "mer" ? width / 2 : width);
    renderNow(st);
  }, [type, scale, enableRotate]);

  // Posisi kamera (globe).
  const camLat = camera?.lat;
  const camLon = camera?.lon;
  const camDist = camera?.distance;
  useEffect(() => {
    const st = stateRef.current;
    if (!st || type !== "globe" || camLat === undefined || camLon === undefined) {
      return;
    }
    placeCamera(st.camera, camLat, camLon, camDist);
    st.controls.update();
    renderNow(st);
  }, [camLat, camLon, camDist, type]);

  useImperativeHandle(
    ref,
    () => ({
      setValues(v) {
        const st = stateRef.current;
        if (st) {
          applyValues(st.uniforms, v);
          renderNow(st);
        }
      },
      setCamera(lat, lon, distance) {
        const st = stateRef.current;
        if (st && latestRef.current.type === "globe") {
          placeCamera(st.camera, lat, lon, distance);
          st.controls.update();
          renderNow(st);
        }
      },
      snapshot() {
        const st = stateRef.current;
        if (!st) {
          return null;
        }
        renderNow(st);
        const canvas = st.renderer.domElement;
        return {url: canvas.toDataURL("image/jpeg", 0.9), width: canvas.width, height: canvas.height};
      },
      downloadPNG(filename) {
        const st = stateRef.current;
        if (!st) {
          return;
        }
        renderNow(st);
        download(st.renderer.domElement.toDataURL(), filename);
      },
      async downloadGIF(onFrame, options) {
        const st = stateRef.current;
        if (!st) {
          return;
        }
        st.animated = false;
        let cancelled = false;
        try {
          const buffer: Uint8Array = await generateGIF(
            st.renderer.domElement,
            (progress: number) => {
              if (onFrame(progress) === false) {
                cancelled = true;
                return false;
              }
              renderNow(st);
            },
            options,
          );
          if (cancelled) {
            return;
          }
          const url = URL.createObjectURL(new Blob([buffer as BlobPart], {type: "image/gif"}));
          download(url, options.filename);
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } finally {
          st.animated = true;
        }
      },
    }),
    [],
  );

  return <div ref={containerRef} className="flex w-full justify-center [&>canvas]:max-w-full" />;
}
