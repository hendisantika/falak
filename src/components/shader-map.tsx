"use client";

import {useEffect, useImperativeHandle, useRef} from "react";
import type {Ref} from "react";
import * as THREE from "three";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";

import {generateGIF} from "@/lib/astro/gif-generator";
import {VERTEX_SHADER} from "@/lib/astro/shaders";

export type MapType = "mer" | "globe" | "ae";

export type Uniforms = Record<string, {value: unknown}>;

export type ShaderMapHandle = {
  /** Render ulang (mis. setelah uniform diubah). */
  render: () => void;
  downloadPNG: (filename: string) => void;
  downloadGIF: (
    onFrame: (progress: number) => boolean | void,
    options: {duration?: number; fps?: number; filename: string},
  ) => Promise<void>;
};

const PADDING = {mer: 0.01, globe: 0.05, ae: 0.05};

function download(href: string, filename: string) {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.click();
}

/**
 * Peta bumi berbasis shader (three.js). Uniform di-mutasi langsung oleh
 * pemanggil, lalu panggil `render()` lewat ref.
 */
export function ShaderMap({
  ref,
  fragmentShader,
  uniforms,
  type,
  scale = 100,
  enableRotate = true,
  camera,
  texture = "/images/earth_1600.jpg",
}: {
  ref?: Ref<ShaderMapHandle>;
  fragmentShader: string;
  uniforms: Uniforms;
  type: MapType;
  /** Lebar peta, persen dari kontainer (10–100). */
  scale?: number;
  enableRotate?: boolean;
  /** Posisi kamera untuk mode globe (radian). */
  camera?: {lat: number; lon: number; distance?: number};
  texture?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.OrthographicCamera;
    controls: OrbitControls;
    mesh: THREE.Mesh;
    models: Record<MapType, THREE.BufferGeometry>;
    animated: boolean;
  } | null>(null);
  const propsRef = useRef({type, scale, enableRotate});
  useEffect(() => {
    propsRef.current = {type, scale, enableRotate};
  }, [type, scale, enableRotate]);

  // Inisialisasi scene sekali.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    const models: Record<MapType, THREE.BufferGeometry> = {
      globe: new THREE.SphereGeometry(1, 128, 64),
      mer: new THREE.PlaneGeometry(2, 2),
      ae: new THREE.CircleGeometry(1, 64),
    };
    const loader = new THREE.TextureLoader();
    uniforms.txtr = {value: loader.load(texture, () => render())};
    if (!uniforms.isAe) {
      uniforms.isAe = {value: 0};
    }
    const material = new THREE.ShaderMaterial({
      uniforms: uniforms as Record<string, THREE.IUniform>,
      vertexShader: VERTEX_SHADER,
      fragmentShader,
    });
    const pad = PADDING[propsRef.current.type];
    const cam = new THREE.OrthographicCamera(-1 - pad, 1 + pad, 1 + pad, -1 - pad, 0.1, 10);
    cam.position.set(0, 0, 4);
    const scene = new THREE.Scene();
    const renderer = new THREE.WebGLRenderer({preserveDrawingBuffer: true});
    renderer.setPixelRatio(window.devicePixelRatio);
    const mesh = new THREE.Mesh(models[propsRef.current.type], material);
    scene.add(mesh);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(cam, renderer.domElement);
    controls.rotateSpeed = 1.0;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableRotate = propsRef.current.enableRotate && propsRef.current.type === "globe";
    controls.addEventListener("change", () => render());

    const state = {renderer, scene, camera: cam, controls, mesh, models, animated: true};
    stateRef.current = state;

    function render() {
      renderer.render(scene, cam);
    }

    function resize() {
      const s = Math.min(100, Math.max(10, propsRef.current.scale));
      const width = Math.floor((container!.clientWidth * s) / 100);
      const height = propsRef.current.type === "mer" ? width / 2 : width;
      renderer.setSize(width, height);
      render();
    }

    let frame = 0;
    function animate() {
      frame = requestAnimationFrame(animate);
      controls.update();
      if (state.animated) {
        render();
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
      (uniforms.txtr?.value as THREE.Texture | undefined)?.dispose();
      renderer.domElement.remove();
      stateRef.current = null;
    };
    // Scene hanya dibuat ulang bila shader/tekstur/uniform object berganti.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fragmentShader, texture, uniforms]);

  // Tipe peta / skala / rotasi.
  useEffect(() => {
    const st = stateRef.current;
    const container = containerRef.current;
    if (!st || !container) {
      return;
    }
    st.mesh.geometry = st.models[type];
    uniforms.isAe.value = type === "ae" ? 1 : 0;
    st.controls.enableRotate = enableRotate && type === "globe";
    if (type !== "globe") {
      st.camera.position.set(0, 0, 4);
      st.controls.update();
    }
    const s = Math.min(100, Math.max(10, scale));
    const width = Math.floor((container.clientWidth * s) / 100);
    st.renderer.setSize(width, type === "mer" ? width / 2 : width);
    st.renderer.render(st.scene, st.camera);
  }, [type, scale, enableRotate, uniforms]);

  // Posisi kamera (globe).
  const camLat = camera?.lat;
  const camLon = camera?.lon;
  const camDist = camera?.distance;
  useEffect(() => {
    const st = stateRef.current;
    if (!st || type !== "globe" || camLat === undefined || camLon === undefined) {
      return;
    }
    const r = camDist || 4;
    const [slon, clon] = [Math.sin(camLon), Math.cos(camLon)];
    const [slat, clat] = [Math.sin(camLat), Math.cos(camLat)];
    st.camera.position.set(r * clat * clon, r * slat, r * clat * slon);
    st.controls.update();
    st.renderer.render(st.scene, st.camera);
  }, [camLat, camLon, camDist, type]);

  useImperativeHandle(
    ref,
    () => ({
      render() {
        const st = stateRef.current;
        st?.renderer.render(st.scene, st.camera);
      },
      downloadPNG(filename) {
        const st = stateRef.current;
        if (!st) {
          return;
        }
        st.renderer.render(st.scene, st.camera);
        download(st.renderer.domElement.toDataURL(), filename);
      },
      async downloadGIF(onFrame, options) {
        const st = stateRef.current;
        if (!st) {
          return;
        }
        st.animated = false;
        try {
          const buffer: Uint8Array = await generateGIF(
            st.renderer.domElement,
            (progress: number) => {
              if (onFrame(progress) === false) {
                return false;
              }
              st.renderer.render(st.scene, st.camera);
            },
            options,
          );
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
