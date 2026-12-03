"use client";

import "leaflet/dist/leaflet.css";

import type * as L from "leaflet";
import {useEffect, useRef, useState} from "react";

/** Ka'bah: 21° 25′ 21,02″ LU, 39° 49′ 34,27″ BT (sama dengan PERSIS Times). */
export const KAABA = {lat: 21 + 25 / 60 + 21.02 / 3600, lon: 39 + 49 / 60 + 34.27 / 3600};

const R = 6371; // km
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Titik tujuan dari (lat, lon) sejauh `km` pada azimut `az` (bola). */
function destination(lat: number, lon: number, az: number, km: number): [number, number] {
  const d = km / R;
  const φ1 = rad(lat);
  const λ1 = rad(lon);
  const θ = rad(az);
  const φ2 = Math.asin(Math.sin(φ1) * Math.cos(d) + Math.cos(φ1) * Math.sin(d) * Math.cos(θ));
  const λ2 = λ1 + Math.atan2(Math.sin(θ) * Math.sin(d) * Math.cos(φ1), Math.cos(d) - Math.sin(φ1) * Math.sin(φ2));
  return [deg(φ2), deg(λ2)];
}

/** Titik-titik lingkaran besar dari a ke b (interpolasi sferis). */
function greatCircle(a: {lat: number; lon: number}, b: {lat: number; lon: number}, n = 128): [number, number][] {
  const toVec = (p: {lat: number; lon: number}) => [
    Math.cos(rad(p.lat)) * Math.cos(rad(p.lon)),
    Math.cos(rad(p.lat)) * Math.sin(rad(p.lon)),
    Math.sin(rad(p.lat)),
  ];
  const va = toVec(a);
  const vb = toVec(b);
  const omega = Math.acos(Math.min(1, Math.max(-1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2])));
  if (omega < 1e-9) {
    return [[a.lat, a.lon]];
  }
  const points: [number, number][] = [];
  let prevLon = a.lon;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const s1 = Math.sin((1 - t) * omega) / Math.sin(omega);
    const s2 = Math.sin(t * omega) / Math.sin(omega);
    const x = s1 * va[0] + s2 * vb[0];
    const y = s1 * va[1] + s2 * vb[1];
    const z = s1 * va[2] + s2 * vb[2];
    let lon = deg(Math.atan2(y, x));
    // Jaga garis tetap menyambung bila melintasi antimeridian.
    while (lon - prevLon > 180) {
      lon -= 360;
    }
    while (lon - prevLon < -180) {
      lon += 360;
    }
    prevLon = lon;
    points.push([deg(Math.atan2(z, Math.hypot(x, y))), lon]);
  }
  return points;
}

type Layer = "street" | "satellite";

const TILES: Record<Layer, {url: string; attribution: string; maxNativeZoom: number}> = {
  street: {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxNativeZoom: 19,
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Citra &copy; Esri, Maxar, Earthstar Geographics",
    maxNativeZoom: 19,
  },
};

const LOCAL_ZOOM = 18;

/**
 * Peta kiblat: garis arah kiblat dari lokasi (untuk dicocokkan dengan bangunan saat diperbesar)
 * dan jalur lingkaran besar sampai Ka'bah.
 */
export function QiblaMap({lat, lon, azimuth, place}: {lat: number; lon: number; azimuth: number; place: string}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const lib = useRef<typeof L | null>(null);
  const overlay = useRef<L.LayerGroup | null>(null);
  const tiles = useRef<L.TileLayer | null>(null);
  const [layer, setLayer] = useState<Layer>("satellite");
  const [ready, setReady] = useState(false);

  // Inisialisasi peta sekali (Leaflet hanya jalan di browser).
  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((mod) => {
      if (cancelled || !box.current) {
        return;
      }
      const Lf = (mod as unknown as {default?: typeof L}).default ?? (mod as unknown as typeof L);
      lib.current = Lf;
      map.current = Lf.map(box.current, {zoomControl: true, attributionControl: true, worldCopyJump: true});
      overlay.current = Lf.layerGroup().addTo(map.current);
      setReady(true);
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Lapisan dasar.
  useEffect(() => {
    const Lf = lib.current;
    if (!ready || !Lf || !map.current) {
      return;
    }
    tiles.current?.remove();
    const t = TILES[layer];
    tiles.current = Lf.tileLayer(t.url, {attribution: t.attribution, maxNativeZoom: t.maxNativeZoom, maxZoom: 21}).addTo(map.current);
  }, [ready, layer]);

  // Garis & penanda.
  useEffect(() => {
    const Lf = lib.current;
    const group = overlay.current;
    if (!ready || !Lf || !group || !map.current) {
      return;
    }
    group.clearLayers();
    const path = greatCircle({lat, lon}, KAABA);
    Lf.polyline(path, {color: "#c9a24a", weight: 3, dashArray: "6 6", opacity: 0.9}).addTo(group);
    // Garis arah kiblat lokal (5 km) dengan azimut metode terpilih: tampak lurus saat diperbesar.
    Lf.polyline([[lat, lon], destination(lat, lon, azimuth, 5)], {color: "#0f6b4f", weight: 5, opacity: 0.95}).addTo(group);
    Lf.polyline([[lat, lon], destination(lat, lon, azimuth, 5)], {color: "#ffffff", weight: 1.5, opacity: 0.9}).addTo(group);
    Lf.circleMarker([lat, lon], {radius: 7, color: "#fff", weight: 2, fillColor: "#0f6b4f", fillOpacity: 1})
      .bindTooltip(place || "Lokasi Anda")
      .addTo(group);
    Lf.circleMarker([KAABA.lat, KAABA.lon], {radius: 7, color: "#fff", weight: 2, fillColor: "#111827", fillOpacity: 1})
      .bindTooltip("Ka'bah")
      .addTo(group);
    map.current.setView([lat, lon], LOCAL_ZOOM);
  }, [ready, lat, lon, azimuth, place]);

  const fitAll = () => {
    const Lf = lib.current;
    if (Lf && map.current) {
      map.current.fitBounds(Lf.latLngBounds(greatCircle({lat, lon}, KAABA)), {padding: [24, 24]});
    }
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <div aria-label="Lapisan peta" className="inline-flex rounded-full bg-default/60 p-0.5" role="radiogroup">
          {(["satellite", "street"] as const).map((l) => (
            <button
              key={l}
              aria-checked={layer === l}
              className={"rounded-full px-3 py-1 transition-colors " + (layer === l ? "bg-zamrud text-white" : "hover:bg-default")}
              role="radio"
              type="button"
              onClick={() => setLayer(l)}
            >
              {l === "satellite" ? "Satelit" : "Peta jalan"}
            </button>
          ))}
        </div>
        <button className="rounded-full px-3 py-1 ring-1 ring-separator hover:bg-default/60" type="button" onClick={() => map.current?.setView([lat, lon], LOCAL_ZOOM)}>
          Lokasi saya
        </button>
        <button className="rounded-full px-3 py-1 ring-1 ring-separator hover:bg-default/60" type="button" onClick={fitAll}>
          Seluruh jalur ke Ka&apos;bah
        </button>
      </div>
      <div ref={box} aria-label="Peta kiblat" className="relative z-0 h-[28rem] overflow-hidden rounded-xl ring-1 ring-separator" role="region" />
      <p className="text-xs text-muted">
        <span className="font-semibold text-zamrud">Garis hijau</span>: arah kiblat dari lokasi Anda (azimut metode terpilih).{" "}
        <span className="font-semibold text-kuningan">Garis putus-putus</span>: jalur terpendek (lingkaran besar) ke Ka&apos;bah;
        tampak melengkung karena proyeksi peta. Perbesar peta untuk mencocokkan arah dengan bangunan atau shaf.
      </p>
    </div>
  );
}
