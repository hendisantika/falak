"use client";

import {Button} from "@heroui/react";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {useMemo, useState} from "react";

import {
  CheckboxField,
  DownloadButtons,
  NumberField,
  Output,
  Panel,
  SelectField,
  TextInput,
} from "@/components/ui";
import type {Option} from "@/components/ui";
import {dms, hms, jdToDate, padMiddle, strToJD} from "@/lib/astro/time";
import {DELTA_T_SOURCE} from "@/lib/delta-t";
import {deltaT as realDeltaT, ephemeris} from "@/lib/ephemeris";
import type {AltMethod, Body, EphemerisRow, TimeScale} from "@/lib/ephemeris";
import {fileName, placeSlug} from "@/lib/export";
import type {ExportTable} from "@/lib/export";
import moment from "@/lib/moment";
import {queryNumber, withQuery} from "@/lib/query";
import {useSettings} from "@/lib/settings";

export type {Body};

type Unit = "s" | "m" | "h" | "d";

const UNITS: Record<Unit, {label: string; value: number}> = {
  s: {label: "Detik", value: 1},
  m: {label: "Menit", value: 60},
  h: {label: "Jam", value: 3600},
  d: {label: "Hari", value: 24 * 3600},
};

const UNIT_OPTIONS: Option<Unit>[] = (Object.keys(UNITS) as Unit[]).map((k) => ({id: k, label: UNITS[k].label}));

type Key = Exclude<keyof EphemerisRow, "jd">;
type Column = {key: Key; label: string; c: string};

/** Urutan kolom awal mengikuti "Data Ephemeris" PERSIS Times. */
const SUN_COLUMNS: Column[] = [
  {key: "lon", label: "Apparent Longitude", c: "App Lon"},
  {key: "lat", label: "Ecliptic Latitude", c: "Ecl Lat"},
  {key: "ra", label: "Apparent Right Ascension", c: "App RA"},
  {key: "dec", label: "Apparent Declination", c: "App Dec"},
  {key: "hp", label: "Horizontal Parallax", c: "HP"},
  {key: "sd", label: "Semi Diameter", c: "SD"},
  {key: "au", label: "True Geocentric Distance (AU)", c: "Jarak(AU)"},
  {key: "eot", label: "Equation of Time", c: "EoT"},
  {key: "gha", label: "GHA", c: "GHA"},
  {key: "lha", label: "LHA", c: "LHA"},
  {key: "alt", label: "Altitude", c: "Alt"},
  {key: "az", label: "Azimut (dari utara)", c: "Az"},
  {key: "range", label: "Jarak (KM)", c: "Jarak(KM)"},
  {key: "deltaT", label: "Delta T (detik)", c: "deltaT"},
];

const MOON_COLUMNS: Column[] = [
  {key: "lon", label: "Apparent Longitude", c: "App Lon"},
  {key: "lat", label: "Apparent Latitude", c: "App Lat"},
  {key: "ra", label: "Apparent Right Ascension", c: "App RA"},
  {key: "dec", label: "Apparent Declination", c: "App Dec"},
  {key: "hp", label: "Horizontal Parallax", c: "HP"},
  {key: "sd", label: "Semi Diameter", c: "SD"},
  {key: "limb", label: "Angle Bright Limb", c: "Bright Limb"},
  {key: "fraction", label: "Fraction Illumination", c: "Fraksi"},
  {key: "gha", label: "GHA", c: "GHA"},
  {key: "lha", label: "LHA", c: "LHA"},
  {key: "alt", label: "Altitude", c: "Alt"},
  {key: "az", label: "Azimut (dari utara)", c: "Az"},
  {key: "elongation", label: "Elongasi", c: "Elongasi"},
  {key: "phase", label: "Sudut Fase", c: "Fase"},
  {key: "range", label: "Jarak (KM)", c: "Jarak(KM)"},
  {key: "deltaT", label: "Delta T (detik)", c: "deltaT"},
];

/** Kolom yang tampil secara default = kolom tabel PERSIS Times. */
const DEFAULT_VISIBLE: Record<Body, Key[]> = {
  sun: ["lon", "lat", "ra", "dec", "hp", "sd", "au", "eot", "gha"],
  moon: ["lon", "lat", "ra", "dec", "hp", "sd", "limb", "fraction", "gha"],
};

const CONFIG = {
  sun: {title: "Ephemeris Matahari", filename: "ephemeris-matahari", columns: SUN_COLUMNS},
  moon: {title: "Ephemeris Bulan", filename: "ephemeris-bulan", columns: MOON_COLUMNS},
} as const;

const ANGLE_FORMAT: Option<"decimal" | "dms">[] = [
  {id: "dms", label: "DMS"},
  {id: "decimal", label: "Desimal"},
];

const ALT_OPTIONS: Option<AltMethod>[] = [
  {id: "g", label: "Geosentris"},
  {id: "t", label: "Toposentris (tanpa refraksi)"},
  {id: "a", label: "Toposentris apparent"},
  {id: "o", label: "Toposentris observed"},
];

const SCALE_OPTIONS: Option<TimeScale>[] = [
  {id: "TD", label: "TD (seperti PERSIS Times)"},
  {id: "UT", label: "UT"},
];

function formatValue(body: Body, key: Key, value: number | undefined, isDms: boolean): string {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return "-";
  }
  switch (key) {
    case "deltaT":
      return value.toFixed(2);
    case "fraction":
      return value.toFixed(8);
    case "au":
      return value.toFixed(9);
    case "range":
      return value.toFixed(body === "sun" ? 1 : 3);
    case "eot":
      return isDms ? hms(value / 60, 0, true) : value.toFixed(4);
    // Presisi detik busur mengikuti tabel PERSIS Times.
    case "lat":
      if (body === "sun") {
        return isDms ? dms(value, 2, true) : value.toFixed(8);
      }
      return isDms ? dms(value, 0) : value.toFixed(6);
    case "hp":
      if (body === "sun") {
        return isDms ? dms(value, 7, true) : value.toFixed(8);
      }
      return isDms ? dms(value, 0) : value.toFixed(6);
    case "sd":
      return isDms ? dms(value, 2, true) : value.toFixed(6);
    default:
      return isDms ? dms(value, 0) : value.toFixed(5);
  }
}

export function EphemerisView({body}: {body: Body}) {
  const config = CONFIG[body];
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const {location} = useSettings();

  // Default = tabel harian PERSIS Times: jam 0–24 TD, interval 1 jam.
  const today = moment().format("YYYY-MM-DD");
  const tomorrow = moment().add(1, "day").format("YYYY-MM-DD");
  const query = {
    lat: queryNumber(params, "lat") ?? location.lat,
    lon: queryNumber(params, "lon") ?? location.lon,
    height: queryNumber(params, "height") ?? location.height ?? 0,
    from: params.get("from") || `${today} 00:00:00`,
    to: params.get("to") || `${tomorrow} 00:00:00`,
    interval: queryNumber(params, "interval") ?? 1,
    unit: ((params.get("unit") as Unit) in UNITS ? params.get("unit") : "h") as Unit,
    scale: (params.get("scale") === "UT" ? "UT" : "TD") as TimeScale,
  };

  const [draft, setDraft] = useState(query);
  const queryKey = params.toString();
  const [syncedKey, setSyncedKey] = useState(queryKey);
  if (syncedKey !== queryKey) {
    setSyncedKey(queryKey);
    setDraft(query);
  }

  const [angle, setAngle] = useState<"decimal" | "dms">("dms");
  const [altMethod, setAltMethod] = useState<AltMethod>("a");
  const [visible, setVisible] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(config.columns.map((c) => [c.key, DEFAULT_VISIBLE[body].includes(c.key)])),
  );

  const {lat, lon, height, from, to, interval, unit, scale} = query;

  const result = useMemo(() => {
    const jd1 = strToJD(from);
    const jd2 = strToJD(to);
    if (!jd1 || !jd2) {
      return {rows: [] as EphemerisRow[], deltaT: 0, error: "Input waktu tidak valid."};
    }
    const step = (interval * UNITS[unit].value) / (24 * 3600);
    const count = (jd2 - jd1) / Math.max(step, 1 / 86400);
    if (count > 20000) {
      return {rows: [] as EphemerisRow[], deltaT: 0, error: "Jumlah baris terlalu banyak (> 20.000). Perbesar interval."};
    }
    const observer = {lat, lon, height};
    const rows: EphemerisRow[] = [];
    for (let i = 0; jd1 + i * step <= jd2 + 1e-9; i++) {
      rows.push(ephemeris(body, jd1 + i * step, observer, scale, altMethod));
    }
    return {rows, deltaT: realDeltaT(jd1), error: ""};
  }, [body, lat, lon, height, from, to, interval, unit, scale, altMethod]);

  const output = useMemo(() => {
    if (result.error) {
      return `Err: ${result.error}`;
    }
    const isDms = angle === "dms";
    const cols = config.columns.filter((c) => visible[c.key]);
    const line = [`      Waktu (${scale})      `, ...cols.map((c) => padMiddle(c.c, 16))].join(" ");
    const garis = "*".repeat(line.length);
    const header = [
      `Data         : ${config.title}`,
      `Lokasi       : ${lat}, ${lon} (${height} m)`,
      `Delta T      : ${result.deltaT.toFixed(2)} detik${scale === "TD" ? " (tabel dihitung per waktu TD, seperti PERSIS Times)" : ""}`,
      `Sumber ΔT    : ${DELTA_T_SOURCE}`,
      garis,
      line,
      garis,
    ].join("\n");
    const body_ = result.rows
      .map((row) =>
        [
          moment(jdToDate(row.jd)).utc().format("YYYY-MM-DD HH:mm:ss "),
          ...cols.map((c) => formatValue(body, c.key, row[c.key], isDms).padStart(16, " ")),
        ].join(" "),
      )
      .join("\n");
    return header + "\n" + body_;
  }, [result, angle, visible, config, body, scale, lat, lon, height]);

  const tables = (): ExportTable[] => {
    const isDms = angle === "dms";
    const cols = config.columns.filter((c) => visible[c.key]);
    return [
      {
        name: config.title,
        meta: [
          ["Lokasi", `${lat}, ${lon} (${height} m)`],
          ["Delta T (detik)", Number(result.deltaT.toFixed(2))],
          ["Sumber ΔT", DELTA_T_SOURCE],
          ["Skala waktu", scale],
        ],
        header: [`Waktu (${scale})`, ...cols.map((c) => c.label)],
        rows: result.rows.map((row) => [
          moment(jdToDate(row.jd)).utc().format("YYYY-MM-DD HH:mm:ss"),
          ...cols.map((c) => formatValue(body, c.key, row[c.key], isDms).trim()),
        ]),
      },
    ];
  };

  function submit() {
    // Pertahankan pilihan objek (?body=) di halaman Data Ephemeris.
    router.push(withQuery(pathname, {body: params.get("body") ?? undefined, ...draft}));
  }

  const half = Math.ceil(config.columns.length / 2);

  return (
    <>
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Panel
          footer={
            <Button size="sm" onPress={submit}>
              Generate
            </Button>
          }
          title="Parameter"
        >
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Latitude" value={draft.lat} onChange={(v) => setDraft({...draft, lat: v})} />
              <NumberField label="Longitude" value={draft.lon} onChange={(v) => setDraft({...draft, lon: v})} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="Ketinggian (m)"
                value={draft.height}
                onChange={(v) => setDraft({...draft, height: v})}
              />
              <SelectField
                label="Skala waktu"
                options={SCALE_OPTIONS}
                value={draft.scale}
                onChange={(v) => setDraft({...draft, scale: v})}
              />
            </div>
            <TextInput
              label={`Dari (${draft.scale})`}
              placeholder="YYYY-MM-DD HH:mm:ss"
              value={draft.from}
              onChange={(v) => setDraft({...draft, from: v})}
            />
            <TextInput
              label={`Sampai (${draft.scale})`}
              placeholder="YYYY-MM-DD HH:mm:ss"
              value={draft.to}
              onChange={(v) => setDraft({...draft, to: v})}
            />
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="Interval"
                value={draft.interval}
                onChange={(v) => setDraft({...draft, interval: v})}
              />
              <SelectField
                label="Satuan"
                options={UNIT_OPTIONS}
                value={draft.unit}
                onChange={(v) => setDraft({...draft, unit: v})}
              />
            </div>
            <button className="hidden" type="submit" />
          </form>
        </Panel>

        <Panel className="lg:col-span-2" title="Tampilan">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid content-start gap-3">
              <SelectField label="Format Sudut" options={ANGLE_FORMAT} value={angle} onChange={setAngle} />
              <SelectField label="Altitude" options={ALT_OPTIONS} value={altMethod} onChange={setAltMethod} />
            </div>
            {[config.columns.slice(0, half), config.columns.slice(half)].map((cols, i) => (
              <div key={i} className="grid content-start gap-2">
                {cols.map((c) => (
                  <CheckboxField
                    key={c.key}
                    isSelected={visible[c.key]}
                    label={c.label}
                    onChange={(v) => setVisible({...visible, [c.key]: v})}
                  />
                ))}
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel
        title={`Hasil (${result.rows.length} baris)`}
        tools={
          <DownloadButtons
            filename={fileName(
              config.filename,
              from.slice(0, 10),
              placeSlug(lat === location.lat && lon === location.lon ? {...location} : {lat, lon}),
            )}
            isDisabled={!result.rows.length}
            tables={tables}
            text={result.rows.length ? output : ""}
          />
        }
      >
        <Output>{output}</Output>
      </Panel>
    </>
  );
}
