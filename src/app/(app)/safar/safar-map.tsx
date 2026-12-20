"use client";

import "leaflet/dist/leaflet.css";

import type * as L from "leaflet";
import {useEffect, useRef, useState} from "react";

import {TILES} from "@/components/map-tiles";
import type {TileLayerKey} from "@/components/map-tiles";
import {greatCircle} from "@/lib/geo-line";
import {reversePlace} from "@/lib/geocode";
import {formatKm} from "@/lib/safar";
import type {SafarPoint} from "@/lib/safar";

type Which = "home" | "dest";

const COLORS: Record<Which, string> = {home: "#059669", dest: "#dc2626"};
/** Warna garis jarak lurus (jarang ada di peta jalan & satelit). */
const LINE_COLOR = "#c026d3";
const LABELS: Record<Which, string> = {home: "Titik 1 · Rumahku", dest: "Titik 2 · Lokasi 2"};

/** Ikon pin (divIcon) agar tidak butuh gambar marker bawaan Leaflet. */
function pinIcon(Lf: typeof L, which: Which) {
  const n = which === "home" ? "1" : "2";
  return Lf.divIcon({
    className: "",
    iconSize: [30, 40],
    iconAnchor: [15, 38],
    html: `<svg width="30" height="40" viewBox="0 0 30 40" aria-hidden="true"><path d="M15 39C15 39 28 23.5 28 14A13 13 0 0 0 2 14C2 23.5 15 39 15 39Z" fill="${COLORS[which]}" stroke="#fff" stroke-width="2"/><text x="15" y="19" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="sans-serif">${n}</text></svg>`,
  });
}

/**
 * Peta Jarak Safar: klik untuk menaruh Titik 1/Titik 2 (bisa digeser), garis lurus geodesik dengan label jarak,
 * dan lingkaran minimal safar di sekitar Rumahku.
 */
export function SafarMap({
  home,
  dest,
  minKm,
  distanceKm,
  fallback,
  fitKey,
  onChange,
}: {
  home: SafarPoint | null;
  dest: SafarPoint | null;
  minKm: number;
  distanceKm: number | null;
  /** Pusat awal peta bila belum ada titik (lokasi di Pengaturan). */
  fallback: {lat: number; lon: number};
  onChange: (which: Which, p: SafarPoint) => void;
  /** Berubah saat titik dipilih dari pencarian: peta menampilkan titik-titiknya. */
  fitKey?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const lib = useRef<typeof L | null>(null);
  const overlay = useRef<L.LayerGroup | null>(null);
  const tiles = useRef<L.TileLayer | null>(null);
  const [ready, setReady] = useState(false);
  const [layer, setLayer] = useState<TileLayerKey>("street");
  const [active, setActive] = useState<Which>(home ? "dest" : "home");
  // Klik peta memakai nilai terbaru tanpa memasang ulang listener.
  const latest = useRef({active, onChange});
  useEffect(() => {
    latest.current = {active, onChange};
  }, [active, onChange]);

  /** Taruh titik, lalu cari nama tempatnya di latar belakang. */
  const place = useRef((which: Which, lat: number, lon: number) => {
    const pt = {name: "", lat: Number(lat.toFixed(6)), lon: Number(lon.toFixed(6))};
    latest.current.onChange(which, pt);
    reversePlace(pt.lat, pt.lon).then((name) => {
      if (name) {
        latest.current.onChange(which, {...pt, name});
      }
    });
  });

  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((mod) => {
      if (cancelled || !box.current) {
        return;
      }
      const Lf = (mod as unknown as {default?: typeof L}).default ?? (mod as unknown as typeof L);
      lib.current = Lf;
      const m = Lf.map(box.current, {worldCopyJump: true});
      if (home && dest) {
        m.fitBounds(Lf.latLngBounds([[home.lat, home.lon], [dest.lat, dest.lon]]), {padding: [60, 60]});
      } else {
        const start = home ?? dest ?? fallback;
        m.setView([start.lat, start.lon], 12);
      }
      m.on("click", (e: L.LeafletMouseEvent) => {
        const which = latest.current.active;
        place.current(which, e.latlng.lat, e.latlng.lng);
        if (which === "home") {
          setActive("dest");
        }
      });
      overlay.current = Lf.layerGroup().addTo(m);
      map.current = m;
      setReady(true);
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // Peta dibuat sekali; titik awal hanya dipakai saat inisialisasi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const Lf = lib.current;
    if (!ready || !Lf || !map.current) {
      return;
    }
    tiles.current?.remove();
    const t = TILES[layer];
    tiles.current = Lf.tileLayer(t.url, {attribution: t.attribution, maxNativeZoom: t.maxNativeZoom, maxZoom: 20}).addTo(map.current);
  }, [ready, layer]);

  // Gambar ulang titik, garis, dan lingkaran.
  useEffect(() => {
    const Lf = lib.current;
    const group = overlay.current;
    if (!ready || !Lf || !group) {
      return;
    }
    group.clearLayers();
    if (home && minKm > 0) {
      Lf.circle([home.lat, home.lon], {
        radius: minKm * 1000,
        color: COLORS.home,
        weight: 1.5,
        dashArray: "6 6",
        fillColor: COLORS.home,
        fillOpacity: 0.06,
        interactive: false,
      }).addTo(group);
    }
    if (home && dest) {
      const path = greatCircle(home, dest, 64);
      // Bayangan + halo putih + inti fuchsia: kontras di peta jalan maupun citra satelit.
      Lf.polyline(path, {color: "#000", weight: 11, opacity: 0.25, interactive: false}).addTo(group);
      Lf.polyline(path, {color: "#fff", weight: 9, opacity: 1, interactive: false}).addTo(group);
      Lf.polyline(path, {color: LINE_COLOR, weight: 5, opacity: 1, interactive: false}).addTo(group);
      if (distanceKm !== null) {
        const mid = path[Math.floor(path.length / 2)];
        Lf.marker(mid, {
          interactive: false,
          icon: Lf.divIcon({
            className: "",
            iconSize: [0, 0],
            html: `<div style="width:max-content;transform:translate(-50%,-130%);white-space:nowrap;background:${LINE_COLOR};color:#fff;font:600 12px sans-serif;padding:3px 8px;border-radius:999px;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)">${formatKm(distanceKm)} km</div>`,
          }),
        }).addTo(group);
      }
    }
    for (const [which, p] of [["home", home], ["dest", dest]] as const) {
      if (!p) {
        continue;
      }
      const marker = Lf.marker([p.lat, p.lon], {draggable: true, icon: pinIcon(Lf, which), title: LABELS[which]});
      marker.bindTooltip(p.name || LABELS[which], {direction: "top", offset: [0, -36]});
      marker.on("dragend", () => {
        const ll = marker.getLatLng();
        place.current(which, ll.lat, ll.lng);
      });
      marker.addTo(group);
    }
  }, [ready, home, dest, minKm, distanceKm]);

  useEffect(() => {
    if (ready && fitKey) {
      fit();
    }
    // Hanya saat pencarian memilih tempat, bukan tiap titik berubah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, ready]);

  function fit() {
    const Lf = lib.current;
    if (!Lf || !map.current) {
      return;
    }
    const pts = [home, dest].filter((p): p is SafarPoint => !!p);
    if (pts.length === 2) {
      map.current.fitBounds(Lf.latLngBounds(pts.map((p) => [p.lat, p.lon] as [number, number])), {padding: [60, 60]});
    } else if (pts.length === 1) {
      map.current.setView([pts[0].lat, pts[0].lon], 13);
    }
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">Klik peta untuk menaruh:</span>
        <div aria-label="Titik yang ditaruh" className="inline-flex rounded-full bg-default/60 p-0.5" role="radiogroup">
          {(["home", "dest"] as const).map((w) => (
            <button
              key={w}
              aria-checked={active === w}
              className={"flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors " + (active === w ? "bg-foreground text-background" : "hover:bg-default")}
              role="radio"
              type="button"
              onClick={() => setActive(w)}
            >
              <span className="inline-block size-2.5 rounded-full" style={{background: COLORS[w]}} />
              {LABELS[w]}
            </button>
          ))}
        </div>
        <div aria-label="Lapisan peta" className="inline-flex rounded-full bg-default/60 p-0.5" role="radiogroup">
          {(["street", "satellite"] as const).map((l) => (
            <button
              key={l}
              aria-checked={layer === l}
              className={"rounded-full px-3 py-1 " + (layer === l ? "bg-zamrud text-white" : "hover:bg-default")}
              role="radio"
              type="button"
              onClick={() => setLayer(l)}
            >
              {l === "street" ? "Peta jalan" : "Satelit"}
            </button>
          ))}
        </div>
        <button className="rounded-full px-3 py-1 ring-1 ring-separator hover:bg-default/60" type="button" onClick={fit}>
          Tampilkan kedua titik
        </button>
      </div>
      <div
        ref={box}
        aria-label="Peta jarak safar"
        className="relative z-0 h-[30rem] cursor-crosshair overflow-hidden rounded-xl ring-1 ring-separator"
        role="region"
      />
      <p className="text-xs text-muted">
        Penanda bisa digeser. Garis = jarak lurus terpendek di permukaan bumi (geodesik Vincenty WGS84). Lingkaran
        putus-putus = radius minimal safar ({minKm} km) dari Rumahku.
      </p>
    </div>
  );
}
