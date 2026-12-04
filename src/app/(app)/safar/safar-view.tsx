"use client";

import {Button} from "@heroui/react";
import {useCallback, useEffect, useMemo, useState} from "react";

import {Rows} from "@/app/(app)/solar-eclipse/[date]/eclipse-info-view";
import {SafarMap} from "@/app/(app)/safar/safar-map";
import {PlaceSearch} from "@/components/settings/settings-forms";
import {DownloadButtons, NumberField, PageHeader, Panel, TextInput} from "@/components/ui";
import {fileName, placeSlug} from "@/lib/export";
import {DEFAULT_MIN_SAFAR_KM, formatCoordinate, formatKm, parseCoordinate, SAFAR_PRESETS, safarDistance} from "@/lib/safar";
import type {SafarPoint} from "@/lib/safar";
import {useSettings} from "@/lib/settings";

const STORE_KEY = "falak:safar";

type Stored = {home?: SafarPoint | null; dest?: SafarPoint | null; min?: number};

function load(): Stored {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}") as Stored;
  } catch {
    return {};
  }
}

function PointPanel({
  title,
  color,
  point,
  onChange,
}: {
  title: string;
  color: string;
  point: SafarPoint | null;
  onChange: (p: SafarPoint | null) => void;
}) {
  const [coord, setCoord] = useState("");
  const [geoStatus, setGeoStatus] = useState("");
  const parsed = coord.trim() ? parseCoordinate(coord) : null;

  function locateDevice() {
    if (!navigator.geolocation) {
      setGeoStatus("Perangkat tidak mendukung lokasi.");
      return;
    }
    setGeoStatus("Mengambil lokasi perangkat...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoStatus("");
        onChange({name: "Lokasi perangkat", lat: pos.coords.latitude, lon: pos.coords.longitude});
      },
      () => setGeoStatus("Lokasi perangkat tidak dapat diambil (izin ditolak atau tidak tersedia)."),
      {enableHighAccuracy: true, timeout: 15000},
    );
  }

  return (
    <Panel
      title={
        <div className="flex items-center gap-2">
          <span aria-hidden className={"inline-block size-3 rounded-full " + color} />
          <span className="text-base font-medium">{title}</span>
        </div>
      }
      tools={
        <Button size="sm" variant="secondary" onPress={locateDevice}>
          Lokasi perangkat
        </Button>
      }
    >
      <div className="mb-3 rounded-xl bg-default/40 px-3 py-2 text-sm">
        {point ? (
          <>
            <div className="font-medium">{point.name || "Koordinat kustom"}</div>
            <div className="font-mono text-xs tabular-nums text-muted">
              {point.lat.toFixed(6)}, {point.lon.toFixed(6)} · {formatCoordinate(point.lat, point.lon)}
            </div>
          </>
        ) : (
          <span className="text-muted">Belum dipilih</span>
        )}
      </div>
      {geoStatus && <p className="mb-2 text-xs text-muted">{geoStatus}</p>}
      <div className="grid gap-3">
        <div className="flex items-end gap-2">
          <TextInput
            label="Atau tempel koordinat"
            placeholder="-6.9711, 107.5174 atau 6° 58′ 15.87″ LS | 107° 31′ 2.77″ BT"
            value={coord}
            onChange={setCoord}
          />
          <Button
            isDisabled={!parsed}
            variant="secondary"
            onPress={() => {
              if (parsed) {
                onChange({name: "", ...parsed});
                setCoord("");
              }
            }}
          >
            Pakai
          </Button>
        </div>
        {coord.trim() && !parsed && <p className="text-xs text-warning">Format koordinat tidak dikenali.</p>}
      </div>
    </Panel>
  );
}

export function SafarView() {
  const {location} = useSettings();
  const [stored] = useState(load);
  const [home, setHome] = useState<SafarPoint | null>(
    () => stored.home ?? {name: location.name || "", lat: location.lat, lon: location.lon},
  );
  const [dest, setDest] = useState<SafarPoint | null>(stored.dest ?? null);
  const [min, setMin] = useState(stored.min ?? DEFAULT_MIN_SAFAR_KM);
  // Bertambah tiap tempat dipilih dari pencarian: peta menyesuaikan ke titik-titiknya.
  const [fitKey, setFitKey] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({home, dest, min}));
    } catch {
      // Penyimpanan tidak tersedia; abaikan.
    }
  }, [home, dest, min]);

  const bias = useMemo(() => ({lat: location.lat, lon: location.lon}), [location.lat, location.lon]);
  const r = home && dest ? safarDistance(home, dest) : null;
  const isSafar = r ? r.jarakKm >= min : false;
  const onMapPick = useCallback((which: "home" | "dest", p: SafarPoint) => (which === "home" ? setHome(p) : setDest(p)), []);
  const label = (p: SafarPoint) => p.name || `${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}`;

  return (
    <>
      <PageHeader title="Jarak Safar" />
      <Panel title="Peta">
        <div className="mb-4 grid gap-3 md:grid-cols-2">
          {(
            [
              ["home", "Titik 1 · Rumahku", "bg-emerald-600"],
              ["dest", "Titik 2 · Lokasi 2", "bg-red-600"],
            ] as const
          ).map(([which, title, color]) => (
            <PlaceSearch
              key={which}
              bias={bias}
              label={
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className={"inline-block size-2.5 rounded-full " + color} />
                  Cari {title}
                </span>
              }
              onPick={async (p) => {
                onMapPick(which, {name: p.label, lat: p.lat, lon: p.lon});
                setFitKey((k) => k + 1);
              }}
            />
          ))}
        </div>
        <SafarMap
          fitKey={fitKey}
          dest={dest}
          distanceKm={r ? r.jarakKm : null}
          fallback={bias}
          home={home}
          minKm={min}
          onChange={onMapPick}
        />
      </Panel>
      <Panel
        className="mt-4"
        title="Jarak Rumahku ke Lokasi 2"
        tools={
          <DownloadButtons
            filename={fileName("jarak-safar", home && placeSlug(home), dest && placeSlug(dest))}
            isDisabled={!r}
            tables={() =>
              home && dest && r
                ? [
                    {
                      name: "Jarak Safar",
                      meta: [
                        ["Metode", "Vincenty (WGS84)"],
                        ["Minimal safar (km)", min],
                        ["Status", isSafar ? "Sudah mencapai jarak safar" : "Belum mencapai jarak safar"],
                      ],
                      header: ["Titik", "Nama", "Lintang", "Bujur", "Koordinat"],
                      rows: [
                        ["Rumahku", label(home), home.lat, home.lon, formatCoordinate(home.lat, home.lon)],
                        ["Lokasi 2", label(dest), dest.lat, dest.lon, formatCoordinate(dest.lat, dest.lon)],
                      ],
                    },
                    {
                      name: "Hasil",
                      header: ["Besaran", "Nilai"],
                      rows: [
                        ["Jarak (km)", Number(r.jarakKm.toFixed(6))],
                        ["Jarak (m)", Number(r.jarakMeter.toFixed(3))],
                        ["Azimut awal (°)", Number(r.azimutAwal.toFixed(6))],
                        ["Azimut balik (°)", Number(r.azimutBalik.toFixed(6))],
                      ],
                    },
                  ]
                : []
            }
          />
        }
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-mono text-3xl font-semibold tabular-nums text-malam">
              {r ? `${formatKm(r.jarakKm)} km` : "—"}
            </div>
            {r && (
              <p className={"mt-1 text-sm font-medium " + (isSafar ? "text-success" : "text-muted")}>
                {isSafar
                  ? `Sudah mencapai jarak safar (≥ ${min} km)`
                  : `Belum mencapai jarak safar (kurang ${formatKm(min - r.jarakKm)} km dari ${min} km)`}
              </p>
            )}
            {!r && <p className="mt-1 text-sm text-muted">{home && dest ? "Jarak tidak dapat dihitung (titik hampir antipodal)." : "Pilih kedua lokasi."}</p>}
          </div>
          <div className="grid gap-2">
            <NumberField className="w-40" label="Minimal safar (km)" value={min} onChange={(v) => setMin(Math.max(0, v))} />
            <div aria-label="Preset jarak minimal safar" className="flex flex-wrap gap-1.5" role="group">
              {SAFAR_PRESETS.map((p) => (
                <Button
                  key={p.km}
                  aria-pressed={min === p.km}
                  size="sm"
                  variant={min === p.km ? "primary" : "secondary"}
                  onPress={() => setMin(p.km)}
                >
                  {p.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
        {r && (
          <div className="mt-4">
            <Rows
              rows={[
                ["Jarak (meter)", r.jarakMeter.toFixed(1)],
                ["Azimut awal Rumahku → Lokasi 2", `${r.azimutAwal.toFixed(2)}°`],
                ["Azimut Lokasi 2 → Rumahku", `${r.azimutBalik.toFixed(2)}°`],
              ]}
            />
          </div>
        )}
        <p className="mt-3 text-xs text-muted">
          Jarak geodesik (garis lurus di permukaan elipsoid WGS84) dengan rumus Vincenty dari @persislabs/persis-times — sama
          dengan Jarak Safar di PERSIS Times. Jarak tempuh di jalan biasanya lebih jauh. Minimal safar bawaan 5 km mengikuti
          PERSIS Times dan dapat diubah (isi sendiri untuk nilai kustom).{" "}
          {SAFAR_PRESETS.map((p) => `${p.label}: ${p.source}`).join(" ")}
        </p>
      </Panel>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <PointPanel color="bg-emerald-600" point={home} title="Titik 1 · Rumahku" onChange={setHome} />
        <PointPanel color="bg-red-600" point={dest} title="Titik 2 · Lokasi 2" onChange={setDest} />
      </div>
    </>
  );
}
