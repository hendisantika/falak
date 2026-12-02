"use client";

import {Label, ProgressBar, Table} from "@heroui/react";
import {useEffect, useMemo, useState} from "react";

import {DownloadButtons, Panel, SelectField} from "@/components/ui";
import {INDONESIA_LOCATIONS} from "@/lib/astro/data";
import type {LocationData} from "@/lib/astro/data";
import {dms} from "@/lib/astro/time";
import {daySlug, fileName} from "@/lib/export";
import {CITY_ELEVATION, hisab} from "@/lib/hilal";
import {useSettings} from "@/lib/settings";

import {deg, localTime, STATUS} from "../hilal-calc";
import {DaySwitch, HilalMonthShell} from "../hilal-month-shell";
import type {HilalMonthContext} from "../hilal-month-shell";

const ALL = "__all__";

const PROVINCES = [...new Set(INDONESIA_LOCATIONS.map((l) => l.propinsi ?? ""))].filter(Boolean);

const COLUMNS = [
  "Lokasi",
  "Bujur",
  "Lintang",
  "Sun Set",
  "Moon Set",
  "Az Matahari",
  "Az Bulan",
  "Alt Hilal",
  "Elongasi",
  "Illums",
  "IR MABIMS",
] as const;

type Row = Record<(typeof COLUMNS)[number], string> & {id: number; visible: boolean};

function zoneMinutes(zone: string): number {
  const sign = zone.startsWith("-") ? -1 : 1;
  const digits = zone.replace(/^[+-]/, "");
  return sign * (Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2) || 0));
}

function cityRow(year: number, month: number, day: number, loc: LocationData): Row {
  const offset = zoneMinutes(loc.zone);
  const r = hisab(year, month, {lat: loc.lat, lon: loc.lon, height: CITY_ELEVATION, offset}, day, CITY_ELEVATION);
  return {
    id: loc.id,
    visible: r.imkanMabimsStatus === 1,
    Lokasi: loc.name,
    Bujur: `${dms(Math.abs(loc.lon), 2)} ${loc.lon < 0 ? "BB" : "BT"}`,
    Lintang: `${dms(Math.abs(loc.lat), 2)} ${loc.lat < 0 ? "LS" : "LU"}`,
    "Sun Set": localTime(r.sunsetJD, offset),
    "Moon Set": r.moonsetJD ? localTime(r.moonsetJD, offset) : "-",
    "Az Matahari": deg(r.sunTopo.azimuth),
    "Az Bulan": deg(r.moonTopo.azimuth),
    "Alt Hilal": deg(r.moonTopo.altitudeObservedCenter),
    Elongasi: deg(r.hilal.elongationGeo),
    Illums: `${r.moonTopo.diskIlluminationFraction.toFixed(2)}%`,
    "IR MABIMS": STATUS.visible(r.imkanMabimsStatus),
  };
}

function IndonesiaTable({year, month, monthName}: HilalMonthContext) {
  const {location} = useSettings();
  const defaultProvince = useMemo(() => {
    const own = INDONESIA_LOCATIONS.find((l) => l.name === location.name)?.propinsi;
    return own && PROVINCES.includes(own) ? own : PROVINCES[0]!;
  }, [location.name]);
  const [province, setProvince] = useState<string>(defaultProvince);
  const [day, setDay] = useState(0);

  const cities = useMemo(
    () => (province === ALL ? INDONESIA_LOCATIONS : INDONESIA_LOCATIONS.filter((l) => l.propinsi === province)),
    [province],
  );

  // Hitung bertahap agar halaman tetap responsif (se-Indonesia = 500+ kota).
  const key = `${year}-${month}-${day}-${province}`;
  const [state, setState] = useState<{key: string; rows: Row[]}>({key: "", rows: []});
  useEffect(() => {
    let cancelled = false;
    const rows: Row[] = [];
    let i = 0;
    function step() {
      if (cancelled) {
        return;
      }
      const end = Math.min(cities.length, i + 10);
      for (; i < end; i++) {
        rows.push(cityRow(year, month, day, cities[i]!));
      }
      setState({key: i >= cities.length ? key : "", rows: [...rows]});
      if (i < cities.length) {
        setTimeout(step, 0);
      }
    }
    setTimeout(step, 0);
    return () => {
      cancelled = true;
    };
  }, [cities, year, month, day, key]);

  const done = state.key === key;
  const progress = cities.length ? Math.round((state.rows.length / cities.length) * 100) : 100;
  const rows = state.rows;

  const tables = () => [
    {
      name: "Hisab Awal Bulan",
      meta: [
        ["Bulan", `${monthName} H`],
        ["Tambah hari", day],
        ["Ketinggian tempat", `${CITY_ELEVATION} m`],
      ] as [string, string | number][],
      header: ["No", ...COLUMNS],
      rows: rows.map((r, i) => [i + 1, ...COLUMNS.map((c) => r[c])]),
    },
  ];

  const visibleCount = rows.filter((r) => r.visible).length;

  return (
    <div className="grid gap-4">
      <Panel title="Parameter">
        <div className="grid items-end gap-3 sm:grid-cols-2">
          <SelectField
            label="Cakupan"
            options={[{id: ALL, label: "Se-Indonesia (semua kota)"}, ...PROVINCES.map((p) => ({id: p, label: p}))]}
            value={province}
            onChange={setProvince}
          />
          <DaySwitch value={day} onChange={setDay} />
        </div>
      </Panel>
      <Panel
        title={`${province === ALL ? "Se-Indonesia" : province} · ${rows.length} kota · ${visibleCount} memenuhi IR MABIMS`}
        tools={done ? <DownloadButtons filename={fileName(
                "hisab",
                `${year}-${String(month).padStart(2, "0")}`,
                "indonesia",
                province === ALL ? "" : province,
                daySlug(day),
              )} tables={tables} /> : null}
      >
        {!done && (
          <ProgressBar aria-label="Progres hisab" className="mb-3" value={progress}>
            <Label>Menghitung… {progress}%</Label>
            <ProgressBar.Track>
              <ProgressBar.Fill />
            </ProgressBar.Track>
          </ProgressBar>
        )}
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label="Hisab per kota" className="min-w-[1100px]">
              <Table.Header>
                <Table.Column isRowHeader>No</Table.Column>
                {COLUMNS.map((c) => (
                  <Table.Column key={c}>{c}</Table.Column>
                ))}
              </Table.Header>
              <Table.Body>
                {rows.map((r, i) => (
                  <Table.Row key={r.id} className={r.visible ? "bg-success-soft" : undefined}>
                    <Table.Cell>{i + 1}</Table.Cell>
                    {COLUMNS.map((c) => (
                      <Table.Cell key={c} className={c === "Lokasi" ? "" : "font-mono text-xs tabular-nums"}>
                        {r[c]}
                      </Table.Cell>
                    ))}
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
        <p className="mt-3 text-xs text-muted">
          Waktu dalam zona masing-masing kota. Azimut & tinggi hilal toposentris (observed, pusat piringan), elongasi
          geosentris; ketinggian {CITY_ELEVATION} m seperti Hisab se-Indonesia PERSIS Times.
        </p>
      </Panel>
    </div>
  );
}

export function HilalIdView() {
  return <HilalMonthShell tab="id">{(ctx) => <IndonesiaTable {...ctx} />}</HilalMonthShell>;
}
