"use client";

import {Button} from "@heroui/react";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {useMemo, useState} from "react";

import {
  CheckboxField,
  DownloadTextButton,
  NumberField,
  Output,
  PageHeader,
  Panel,
  SelectField,
  TextInput,
} from "@/components/ui";
import type {Option} from "@/components/ui";
import {Globe, R2D} from "@/lib/astro/horison";
import {Moon, Solar} from "@/lib/astro/position";
import {dms, jdToDate, padMiddle, strToJD} from "@/lib/astro/time";
import moment from "@/lib/moment";
import {queryNumber, withQuery} from "@/lib/query";
import {useSettings} from "@/lib/settings";

export type Body = "sun" | "moon";

type Unit = "s" | "m" | "h" | "d";

const UNITS: Record<Unit, {label: string; value: number}> = {
  s: {label: "Detik", value: 1},
  m: {label: "Menit", value: 60},
  h: {label: "Jam", value: 3600},
  d: {label: "Hari", value: 24 * 3600},
};

const UNIT_OPTIONS: Option<Unit>[] = (Object.keys(UNITS) as Unit[]).map((k) => ({id: k, label: UNITS[k].label}));

type Column = {key: string; label: string; c: string};

const COMMON_COLUMNS: Column[] = [
  {key: "jd", label: "Julian Day", c: "Julian Day"},
  {key: "lon", label: "Longitude (°)", c: "Lon(°)"},
  {key: "lat", label: "Latitude (°)", c: "Lat(°)"},
  {key: "ra", label: "RA (°)", c: "RA(°)"},
  {key: "gha", label: "GHA (°)", c: "GHA(°)"},
  {key: "dec", label: "Dec (°)", c: "Dec(°)"},
  {key: "alt", label: "Altitude (°)", c: "Alt(°)"},
  {key: "az", label: "Azimut (selatan °)", c: "Az(°)"},
  {key: "range", label: "Jarak (KM)", c: "Jarak(KM)"},
  {key: "hp", label: "Horizontal Paralax (°)", c: "HP(°)"},
  {key: "sd", label: "Semi Diameter (°)", c: "SD(°)"},
];

const TAIL_COLUMNS: Column[] = [
  {key: "deltaT", label: "Delta T (detik)", c: "deltaT"},
  {key: "gst", label: "GST (°)", c: "GST(°)"},
  {key: "ε", label: "Obliquity ε (°)", c: "ε(°)"},
];

const MOON_COLUMNS: Column[] = [
  {key: "phase", label: "Fase (°)", c: "  Fase(°)  "},
  {key: "fraction", label: "Fraksi iluminasi (%)", c: "Fraksi(%)"},
  {key: "elongation", label: "Elongasi (°)", c: "Elongasi(°)"},
];

const CONFIG = {
  sun: {
    title: "Posisi Matahari",
    path: "/sun",
    filename: "posisi-matahari.txt",
    columns: [...COMMON_COLUMNS, ...TAIL_COLUMNS],
  },
  moon: {
    title: "Posisi Bulan",
    path: "/moon",
    filename: "posisi-bulan.txt",
    columns: [...COMMON_COLUMNS, ...MOON_COLUMNS, ...TAIL_COLUMNS],
  },
} as const;

const ANGLE_FORMAT: Option<"decimal" | "dms">[] = [
  {id: "decimal", label: "Desimal"},
  {id: "dms", label: "DMS"},
];

const ALT_OPTIONS: Option<"g" | "t" | "a">[] = [
  {id: "g", label: "Geosentris"},
  {id: "t", label: "Toposentris"},
  {id: "a", label: "Apparent"},
];

type Row = Record<string, number> & {jd: number};

let solar: InstanceType<typeof Solar> | null = null;
let moonPos: InstanceType<typeof Moon> | null = null;

function getBody(body: Body) {
  if (body === "sun") {
    return (solar ??= new Solar());
  }
  if (!moonPos) {
    moonPos = new Moon();
    (moonPos as unknown as {solar: unknown}).solar = new Solar();
  }
  return moonPos;
}

function formatValue(body: Body, key: string, value: number, isDms: boolean): string {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return "-";
  }
  switch (key) {
    case "jd":
      return value.toFixed(6);
    case "deltaT":
      return value.toFixed(2);
    case "fraction":
      return value.toFixed(2);
    case "range":
      return value.toFixed(body === "sun" ? 1 : 3);
    case "lat":
      if (body === "sun") {
        return isDms ? dms(value, 5, true) : value.toFixed(8);
      }
      return isDms ? dms(value, 2) : value.toFixed(5);
    case "hp":
      if (body === "sun") {
        return isDms ? dms(value, 5, true) : value.toFixed(8);
      }
      return isDms ? dms(value, 3, true) : value.toFixed(6);
    case "sd":
      return isDms ? dms(value, 3, true) : value.toFixed(6);
    default:
      return isDms ? dms(value, 2) : value.toFixed(5);
  }
}

export function EphemerisView({body}: {body: Body}) {
  const config = CONFIG[body];
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const {location} = useSettings();

  const today = moment().format("YYYY-MM-DD");
  const query = {
    lat: queryNumber(params, "lat") ?? location.lat,
    lon: queryNumber(params, "lon") ?? location.lon,
    from: params.get("from") || `${today} 00:00:00`,
    to: params.get("to") || `${today} 23:59:59`,
    interval: queryNumber(params, "interval") ?? 1,
    unit: ((params.get("unit") as Unit) in UNITS ? params.get("unit") : "h") as Unit,
  };

  const [draft, setDraft] = useState(query);
  const queryKey = params.toString();
  const [syncedKey, setSyncedKey] = useState(queryKey);
  if (syncedKey !== queryKey) {
    setSyncedKey(queryKey);
    setDraft(query);
  }

  const [angle, setAngle] = useState<"decimal" | "dms">("decimal");
  const [altMethod, setAltMethod] = useState<"g" | "t" | "a">("a");
  const [visible, setVisible] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(config.columns.map((c) => [c.key, true])),
  );

  const {lat, lon, from, to, interval, unit} = query;

  const result = useMemo(() => {
    const globe = Globe.fromLoc({lat, lon});
    const jd1 = strToJD(from);
    const jd2 = strToJD(to);
    if (!jd1 || !jd2) {
      return {globe, rows: [] as Row[], error: "Input waktu tidak valid."};
    }
    const step = (interval * UNITS[unit].value) / (24 * 3600);
    const count = (jd2 - jd1) / Math.max(step, 1 / 86400);
    if (count > 20000) {
      return {globe, rows: [] as Row[], error: "Jumlah baris terlalu banyak (> 20.000). Perbesar interval."};
    }
    const rows = (getBody(body).list(jd1, jd2, step, globe, {alt: altMethod}) as Row[]).map((v) => {
      const r: Row = {...v};
      for (const k of ["lon", "lat", "ra", "dec", "alt", "az", "ε", "sd", "hp", "gha", "phase", "elongation"]) {
        if (typeof r[k] === "number") {
          r[k] *= R2D;
        }
      }
      r.az = ((r.az % 360) + 360) % 360;
      if (typeof r.fraction === "number") {
        r.fraction *= 100;
      }
      return r;
    });
    return {globe, rows, error: ""};
  }, [body, lat, lon, from, to, interval, unit, altMethod]);

  const output = useMemo(() => {
    if (result.error) {
      return `Err: ${result.error}`;
    }
    const isDms = angle === "dms";
    const cols = config.columns.filter((c) => visible[c.key]);
    const line = ["      Time(UT)       ", ...cols.map((c) => padMiddle(c.c, 15))].join(" ");
    const garis = "*".repeat(line.length);
    const header = [`Data         : ${config.title}`, `Lokasi       : ${result.globe}`, garis, line, garis].join(
      "\n",
    );
    const body_ = result.rows
      .map((row) =>
        [
          moment(jdToDate(row.jd)).utc().format("YYYY-MM-DD HH:mm:ss "),
          ...cols.map((c) => formatValue(body, c.key, row[c.key], isDms).padStart(15, " ")),
        ].join(" "),
      )
      .join("\n");
    return header + "\n" + body_;
  }, [result, angle, visible, config, body]);

  function submit() {
    router.push(withQuery(pathname, {...draft}));
  }

  const half = Math.ceil(config.columns.length / 2);

  return (
    <>
      <PageHeader title={config.title} />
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
            <TextInput
              label="Dari (UT)"
              placeholder="YYYY-MM-DD HH:mm:ss"
              value={draft.from}
              onChange={(v) => setDraft({...draft, from: v})}
            />
            <TextInput
              label="Sampai (UT)"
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
        tools={<DownloadTextButton content={result.rows.length ? output : ""} filename={config.filename} />}
      >
        <Output>{output}</Output>
      </Panel>
    </>
  );
}
