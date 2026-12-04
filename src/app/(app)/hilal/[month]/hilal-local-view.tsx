"use client";

import {useMemo, useState} from "react";
import type {ReactNode} from "react";

import {DownloadButtons, Panel} from "@/components/ui";
import {dms} from "@/lib/astro/time";
import {daySlug, fileName, placeSlug} from "@/lib/export";
import {hisab} from "@/lib/hilal";
import {useSettings} from "@/lib/settings";

import {hisabSections, sectionsToTables, sectionsToText, zoneName} from "./hilal-calc";
import type {Section} from "./hilal-calc";
import {DaySwitch, HilalMonthShell} from "./hilal-month-shell";
import type {HilalMonthContext} from "./hilal-month-shell";
import {hijriDayMs, tzMinutes} from "@/lib/tz";

type View = "geo" | "topo";

function GeoTopo({value, onChange}: {value: View; onChange: (v: View) => void}) {
  return (
    <div className="flex gap-1 rounded-lg bg-default/60 p-0.5" role="group" aria-label="Geosentris / toposentris">
      {(["geo", "topo"] as const).map((v) => (
        <button
          key={v}
          aria-pressed={v === value}
          className={
            "rounded-md px-2.5 py-1 text-xs font-medium transition-colors " +
            (v === value ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground")
          }
          type="button"
          onClick={() => onChange(v)}
        >
          {v === "geo" ? "Geo" : "Topo"}
        </button>
      ))}
    </div>
  );
}

function SectionPanel({section, tools}: {section: Section; tools?: ReactNode}) {
  return (
    <Panel title={section.title} tools={tools}>
      <dl className="divide-y divide-separator text-sm">
        {section.fields.map((f) => (
          <div key={f.label} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-1.5">
            <dt className="text-muted">{f.label}</dt>
            <dd className="text-right font-mono tabular-nums">{f.value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

function LocalHisab({year, month, monthName}: HilalMonthContext) {
  const {location, criteria} = useSettings();
  const [day, setDay] = useState(0);
  const [sunView, setSunView] = useState<View>("geo");
  const [moonView, setMoonView] = useState<View>("geo");
  // Offset pada tanggal peristiwa (zona ber-DST bisa berbeda dengan hari ini).
  const offset = tzMinutes(location, hijriDayMs(year, month, 0));

  const result = useMemo(() => hisab(year, month, location, day), [year, month, location, day]);
  const sections = useMemo(
    () => hisabSections(result, offset, {sun: sunView, moon: moonView}),
    [result, offset, sunView, moonView],
  );

  const lokasi = useMemo<Section>(() => ({
    title: "Lokasi",
    fields: [
      {label: "Nama", value: location.name || "Koordinat kustom"},
      {label: "Latitude", value: `${dms(Math.abs(location.lat), 2)} ${location.lat < 0 ? "LS" : "LU"}`},
      {label: "Longitude", value: `${dms(Math.abs(location.lon), 2)} ${location.lon < 0 ? "BB" : "BT"}`},
      {label: "Time Zone", value: `UTC${offset >= 0 ? "+" : ""}${offset / 60} (${zoneName(offset)})`},
      {label: "Elevation", value: `${location.height || 0} Mdpl`},
    ],
  }), [location, offset]);

  const {text, tables} = useMemo(() => {
    const all = hisabSections(result, offset, {sun: "geo", moon: "geo"});
    const topo = hisabSections(result, offset, {sun: "topo", moon: "topo"});
    const list = [lokasi, all.time, all.sun, topo.sun, all.moon, topo.moon, all.criteria];
    const meta: [string, string][] = [
      ["Data", "Hisab Awal Bulan (PERSIS Times)"],
      ["Bulan", `${monthName} H`],
      ["Tambah", `${day} hari`],
    ];
    return {
      text: sectionsToText(
        meta.map(([k, v]) => `${k.padEnd(6)} : ${v}`),
        list,
      ),
      tables: sectionsToTables(meta, list),
    };
  }, [result, offset, monthName, day, lokasi]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DaySwitch value={day} onChange={setDay} />
        <DownloadButtons filename={fileName("hisab", `${year}-${String(month).padStart(2, "0")}`, placeSlug(location), criteria, daySlug(day))} tables={tables} text={text} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="grid content-start gap-4">
          <SectionPanel section={lokasi} />
          <SectionPanel section={sections.time} />
          <SectionPanel section={sections.criteria} />
        </div>
        <div className="grid content-start gap-4">
          <SectionPanel section={sections.sun} tools={<GeoTopo value={sunView} onChange={setSunView} />} />
          <SectionPanel section={sections.moon} tools={<GeoTopo value={moonView} onChange={setMoonView} />} />
        </div>
      </div>
      <p className="text-xs text-muted">
        Dihitung dengan HisabAwalBulanService (@persislabs/persis-times), sama dengan Almanak › Hisab di PERSIS Times.
        Ketinggian tempat diambil dari Pengaturan; tekanan 1010 mbar, suhu 10 °C.
      </p>
    </div>
  );
}

export function HilalLocalView() {
  return <HilalMonthShell tab="local">{(ctx) => <LocalHisab {...ctx} />}</HilalMonthShell>;
}
