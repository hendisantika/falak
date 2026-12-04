"use client";

import {useMemo, useState} from "react";

import {DownloadButtons, Panel} from "@/components/ui";
import {centralDurationLabel} from "@/lib/eclipse";
import type {SolarEclipseGlobalResult} from "@/lib/eclipse";
import {fileName} from "@/lib/export";
import type {ExportTable} from "@/lib/export";

import {formatDms, formatDuration, formatHms, formatJd} from "../eclipse-shared";
import type {TimeScale} from "../eclipse-shared";
import {EclipseShell} from "./eclipse-shell";
import type {EclipseContext} from "./eclipse-shell";

type Contact = "P1" | "U1" | "C1" | "U2" | "P2" | "Mx" | "P3" | "U3" | "C2" | "U4" | "P4";

export const CONTACTS: {key: Contact; label: string}[] = [
  {key: "P1", label: "P1 · Penumbra eksternal mulai"},
  {key: "U1", label: "U1 · Umbra eksternal mulai"},
  {key: "C1", label: "C1 · Titik sentral mulai"},
  {key: "U2", label: "U2 · Umbra internal mulai"},
  {key: "P2", label: "P2 · Penumbra internal mulai"},
  {key: "Mx", label: "MX · Puncak gerhana"},
  {key: "P3", label: "P3 · Penumbra internal akhir"},
  {key: "U3", label: "U3 · Umbra internal akhir"},
  {key: "C2", label: "C2 · Titik sentral akhir"},
  {key: "U4", label: "U4 · Umbra eksternal akhir"},
  {key: "P4", label: "P4 · Penumbra eksternal akhir"},
];

type AnyRecord = Record<string, number | null | undefined>;

function contactValue(r: SolarEclipseGlobalResult, prefix: string, key: Contact): number | null | undefined {
  const k = key === "Mx" ? "Mx" : key;
  return (r as unknown as AnyRecord)[`${prefix}${k}`];
}

export function contactJd(r: SolarEclipseGlobalResult, key: Contact, scale: TimeScale) {
  const name = key === "Mx" ? "mx" : key.toLowerCase();
  return (r as unknown as AnyRecord)[`${name}${scale}`];
}

export function ScaleSwitch({value, onChange}: {value: TimeScale; onChange: (v: TimeScale) => void}) {
  return (
    <div className="flex gap-1 rounded-lg bg-default/60 p-0.5" role="group" aria-label="Skala waktu">
      {(["UT", "TD"] as const).map((v) => (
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
          {v}
        </button>
      ))}
    </div>
  );
}

function fixed(v: number | null | undefined, n: number) {
  return v === null || v === undefined || !Number.isFinite(v) ? "-" : v.toFixed(n);
}

export function BesselianTable({b}: {b: NonNullable<SolarEclipseGlobalResult["besselian"]>}) {
  const rows: [string, number[] | null][] = [
    ["x", b.x],
    ["y", b.y],
    ["δ", b.d],
    ["μ", b.mu],
    ["l₁", b.l1],
    ["l₂", b.l2],
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full font-mono text-xs">
        <thead>
          <tr className="text-muted">
            <th className="py-1 pr-3 text-left">n</th>
            {[0, 1, 2, 3, 4].map((i) => (
              <th key={i} className="py-1 pl-3 text-right font-medium">
                {i}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, c]) => (
            <tr key={name} className="border-t border-separator">
              <th className="py-1 pr-3 text-left font-medium">{name}</th>
              {[0, 1, 2, 3, 4].map((i) => (
                <td key={i} className="py-1 pl-3 text-right tabular-nums">
                  {fixed(c?.[i], 5)}
                </td>
              ))}
            </tr>
          ))}
          <tr className="border-t border-separator">
            <th className="py-1 pr-3 text-left font-medium">tan f</th>
            <td className="py-1 pl-3 text-right tabular-nums" colSpan={5}>
              f₁ = {fixed(b.tanf1, 7)} · f₂ = {fixed(b.tanf2, 7)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function Rows({rows}: {rows: [string, string][]}) {
  return (
    <dl className="divide-y divide-separator text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-1.5">
          <dt className="text-muted">{k}</dt>
          <dd className="text-right font-mono tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function PeakEphemeris({sun, moon}: {sun?: EphemerisLike | null; moon?: EphemerisLike | null}) {
  const body = (e?: EphemerisLike | null): [string, string][] => [
    ["Asensio Rekta", formatHms(e?.ra)],
    ["Deklinasi", formatDms(e?.dec)],
    ["Semi Diameter", formatDms(e?.sd)],
    ["Horizontal Parallax", formatDms(e?.hp)],
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <h3 className="mb-1 text-sm font-semibold">Matahari</h3>
        <Rows rows={body(sun)} />
      </div>
      <div>
        <h3 className="mb-1 text-sm font-semibold">Bulan</h3>
        <Rows rows={body(moon)} />
      </div>
    </div>
  );
}

type EphemerisLike = {ra?: number | null; dec?: number | null; sd?: number | null; hp?: number | null};

function GlobalInfo({global: r, date, id}: EclipseContext) {
  const [scale, setScale] = useState<TimeScale>("UT");
  const contacts = CONTACTS.filter((c) => contactJd(r, c.key, "TD") != null);

  const text = useMemo(() => {
    const lines = [
      `Data        : Gerhana Matahari Global (PERSIS Times)`,
      `Gerhana     : ${r.jenis} ${date} (${id.replace(/(\d+)-(\d+)/, "$2/$1")} H)`,
      `Magnitudo   : ${fixed(r.magnitude, 4)}`,
      `${centralDurationLabel(r.jenis).replace("Durasi ", "").padEnd(12)}: ${formatDuration(r.durasiTotalitas)}`,
      `Lebar jalur : ${r.lebar && r.lebar > 0 ? `${r.lebar.toFixed(1)} km` : "-"}`,
      "",
      `${"Kontak".padEnd(34)}${"UT".padEnd(40)}${"TD".padEnd(40)}${"Longitude".padStart(12)}${"Latitude".padStart(12)}`,
      ...contacts.map((c) => {
        const ut = formatJd(contactJd(r, c.key, "UT"));
        const td = formatJd(contactJd(r, c.key, "TD"));
        return `${c.label.padEnd(34)}${`${ut.date} ${ut.time}`.padEnd(40)}${`${td.date} ${td.time}`.padEnd(40)}${fixed(contactValue(r, "lon", c.key), 4).padStart(12)}${fixed(contactValue(r, "lat", c.key), 4).padStart(12)}`;
      }),
    ];
    const b = r.besselian;
    if (b) {
      lines.push("", `Elemen Besselian: T0 = ${b.t0} TD, ΔT = ${fixed(b.deltaT, 1)} s`);
      for (const [n, c] of [["x", b.x], ["y", b.y], ["d", b.d], ["mu", b.mu], ["l1", b.l1], ["l2", b.l2]] as const) {
        lines.push(`${n.padEnd(4)}${(c ?? []).map((v) => v.toFixed(7).padStart(16)).join("")}`);
      }
      lines.push(`tanf1 ${fixed(b.tanf1, 7)}  tanf2 ${fixed(b.tanf2, 7)}`);
    }
    return lines.join("\n");
  }, [r, date, id, contacts]);

  const tables = (): ExportTable[] => {
    const num = (v: number | null | undefined, n: number) => (v === null || v === undefined || !Number.isFinite(v) ? null : Number(v.toFixed(n)));
    const jd = (key: Contact, s: TimeScale) => {
      const t = formatJd(contactJd(r, key, s));
      return `${t.date} ${t.time}`;
    };
    const peak = (name: string, e?: EphemerisLike | null): ExportTable["rows"] => [
      [name, "Asensio Rekta", formatHms(e?.ra)],
      [name, "Deklinasi", formatDms(e?.dec)],
      [name, "Semi Diameter", formatDms(e?.sd)],
      [name, "Horizontal Parallax", formatDms(e?.hp)],
    ];
    const list: ExportTable[] = [
      {
        name: "Gerhana Matahari Global",
        meta: [
          ["Gerhana", `${r.jenis} ${date}`],
          ["Bulan Hijriah", id.replace(/(\d+)-(\d+)/, "$2/$1 H")],
          ["Magnitudo", num(r.magnitude, 4)],
          [centralDurationLabel(r.jenis), formatDuration(r.durasiTotalitas)],
          ["Lebar Jalur (km)", r.lebar && r.lebar > 0 ? num(r.lebar, 1) : "-"],
        ],
      },
      {
        name: "Waktu & Koordinat Kontak",
        header: ["Kontak", "UT", "TD", "Longitude (°)", "Latitude (°)", "Azimuth (°)", "Altitude (°)"],
        rows: contacts.map((c) => [
          c.label,
          jd(c.key, "UT"),
          jd(c.key, "TD"),
          num(contactValue(r, "lon", c.key), 4),
          num(contactValue(r, "lat", c.key), 4),
          num(contactValue(r, "azm", c.key), 2),
          num(contactValue(r, "alt", c.key), 2),
        ]),
      },
      {name: "Data Puncak", header: ["Benda", "Besaran", "Nilai"], rows: [...peak("Matahari", r.sunEphemeris)!, ...peak("Bulan", r.moonEphemeris)!]},
    ];
    const b = r.besselian;
    if (b) {
      list.push({
        name: "Elemen Besselian",
        meta: [
          ["T0 (TD)", b.t0],
          ["ΔT (s)", num(b.deltaT, 1)],
          ["tan f1", num(b.tanf1, 7)],
          ["tan f2", num(b.tanf2, 7)],
        ],
        header: ["Elemen", "n=0", "n=1", "n=2", "n=3", "n=4"],
        rows: (
          [
            ["x", b.x],
            ["y", b.y],
            ["d", b.d],
            ["mu", b.mu],
            ["l1", b.l1],
            ["l2", b.l2],
          ] as const
        ).map(([n, c]) => [n, ...[0, 1, 2, 3, 4].map((i) => num(c?.[i], 7))]),
      });
    }
    return list;
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel
        title="Waktu Kontak"
        tools={
          <div className="flex items-center gap-2">
            <ScaleSwitch value={scale} onChange={setScale} />
            <DownloadButtons filename={fileName("gerhana-matahari", date)} tables={tables} text={text} />
          </div>
        }
      >
        <Rows
          rows={contacts.map((c) => {
            const t = formatJd(contactJd(r, c.key, scale));
            return [c.label, `${t.date} ${t.time} ${scale}`];
          })}
        />
      </Panel>
      <div className="grid content-start gap-4">
        <Panel title="Parameter Gerhana">
          <Rows
            rows={[
              ["Jenis", r.jenis ?? "-"],
              ["Magnitudo", fixed(r.magnitude, 4)],
              [centralDurationLabel(r.jenis), formatDuration(r.durasiTotalitas)],
              ["Lebar Jalur", r.lebar && r.lebar > 0 ? `${r.lebar.toFixed(1)} km` : "-"],
            ]}
          />
        </Panel>
        <Panel title="Data Puncak Gerhana">
          <PeakEphemeris moon={r.moonEphemeris} sun={r.sunEphemeris} />
        </Panel>
      </div>
      <Panel title="Koordinat Gerhana">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1 pr-3 font-medium">Fase</th>
                <th className="py-1 pr-3 text-right font-medium">Longitude</th>
                <th className="py-1 pr-3 text-right font-medium">Latitude</th>
                <th className="py-1 pr-3 text-right font-medium">Azimuth</th>
                <th className="py-1 text-right font-medium">Altitude</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c.key} className="border-t border-separator font-mono tabular-nums">
                  <td className="py-1 pr-3 font-sans">{c.label}</td>
                  <td className="py-1 pr-3 text-right">{fixed(contactValue(r, "lon", c.key), 4)}°</td>
                  <td className="py-1 pr-3 text-right">{fixed(contactValue(r, "lat", c.key), 4)}°</td>
                  <td className="py-1 pr-3 text-right">{fixed(contactValue(r, "azm", c.key), 2)}°</td>
                  <td className="py-1 text-right">{fixed(contactValue(r, "alt", c.key), 2)}°</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">Bujur timur positif.</p>
      </Panel>
      {r.besselian && (
        <Panel title={`Elemen Besselian · T0 ${r.besselian.t0}.00 TD · ΔT ${fixed(r.besselian.deltaT, 1)} s`}>
          <BesselianTable b={r.besselian} />
        </Panel>
      )}
    </div>
  );
}

export function EclipseInfoView() {
  return <EclipseShell tab="info">{(ctx) => <GlobalInfo {...ctx} />}</EclipseShell>;
}
