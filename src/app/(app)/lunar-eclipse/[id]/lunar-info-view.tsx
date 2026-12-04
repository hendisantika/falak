"use client";

import {useMemo} from "react";

import {formatDuration, formatJd} from "@/app/(app)/solar-eclipse/eclipse-shared";
import {PeakEphemeris, Rows} from "@/app/(app)/solar-eclipse/[date]/eclipse-info-view";
import {DownloadButtons, Panel} from "@/components/ui";
import {fileName} from "@/lib/export";
import type {ExportTable} from "@/lib/export";
import {LUNAR_CONTACTS, LUNAR_KIND_LABELS, lunarKind, PENUMBRAL_NOTE, FAINT_PENUMBRAL_NOTE, isFaintPenumbral} from "@/lib/lunar-eclipse";
import type {LunarBesselianResult, LunarEclipseGlobalResult, LunarEclipseLocalResult} from "@/lib/lunar-eclipse";

import {LunarShell} from "./lunar-shell";
import type {LunarContext} from "./lunar-shell";
import {zoneLabel} from "@/lib/tz";

type AnyRecord = Record<string, number | null | undefined>;

export function fixed(v: number | null | undefined, n: number) {
  return v === null || v === undefined || !Number.isFinite(v) ? "-" : v.toFixed(n);
}

export function num(v: number | null | undefined, n: number) {
  return v === null || v === undefined || !Number.isFinite(v) ? null : Number(v.toFixed(n));
}

/** Kontak yang ada pada gerhana ini (penumbra tidak punya U1–U4, sebagian tidak punya U2/U3). */
export function presentContacts(r: LunarEclipseGlobalResult | LunarEclipseLocalResult) {
  const rec = r as unknown as AnyRecord;
  return LUNAR_CONTACTS.filter((c) => typeof rec[c.key] === "number");
}

const BESSELIAN_ROWS: [string, keyof LunarBesselianResult][] = [
  ["x", "x"],
  ["y", "y"],
  ["f₁", "f1"],
  ["f₂", "f2"],
  ["δ", "d"],
  ["μ", "mu"],
];

export function LunarBesselianTable({b}: {b: LunarBesselianResult}) {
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
          {BESSELIAN_ROWS.map(([name, key]) => (
            <tr key={name} className="border-t border-separator">
              <th className="py-1 pr-3 text-left font-medium">{name}</th>
              {[0, 1, 2, 3, 4].map((i) => (
                <td key={i} className="py-1 pl-3 text-right tabular-nums">
                  {fixed((b[key] as number[] | undefined)?.[i], 5)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Tabel ekspor bersama (global & lokal). `offset` = menit; 0 = UT. */
export function lunarTables(
  title: string,
  meta: [string, string | number | null][],
  r: LunarEclipseGlobalResult | LunarEclipseLocalResult,
  offset: number,
  withHorizon: boolean,
): ExportTable[] {
  const rec = r as unknown as AnyRecord;
  const zone = offset ? zoneLabel(offset) : "UT";
  const contacts = presentContacts(r);
  const list: ExportTable[] = [
    {
      name: title,
      meta: [
        ...meta,
        ["Jenis", LUNAR_KIND_LABELS[lunarKind(r.jenis)]],
        ["Magnitudo Penumbra", num(r.magnitudePenumbral, 4)],
        ["Magnitudo Umbra", num(r.magnitudeUmbral, 4)],
        ["Radius Penumbra (°)", num(r.radiusPenumbral, 4)],
        ["Radius Umbra (°)", num(r.radiusUmbral, 4)],
        ["Durasi Penumbra", formatDuration(r.durasiPenumbral)],
        ["Durasi Umbra", formatDuration(r.durasiUmbral)],
        ["Durasi Total", formatDuration(r.durasiTotal)],
      ],
    },
    {
      name: "Waktu Kontak",
      header: ["Kontak", "Tanggal", `Jam (${zone})`, ...(withHorizon ? ["Azimuth (°)", "Altitude (°)"] : [])],
      rows: contacts.map((c) => {
        const t = formatJd(rec[c.key], offset);
        return [c.label, t.date, t.time, ...(withHorizon ? [num(rec[c.azm], 2), num(rec[c.alt], 2)] : [])];
      }),
    },
  ];
  const b = r.besselian;
  if (b) {
    list.push({
      name: "Elemen Besselian",
      meta: [
        ["T0 (TD)", b.t0],
        ["ΔT (s)", num(b.deltaT, 1)],
      ],
      header: ["Elemen", "n=0", "n=1", "n=2", "n=3", "n=4"],
      rows: BESSELIAN_ROWS.map(([name, key]) => [name, ...[0, 1, 2, 3, 4].map((i) => num((b[key] as number[])[i], 7))]),
    });
  }
  return list;
}

function GlobalInfo({global: r, date, id, year, month}: LunarContext) {
  const rec = r as unknown as AnyRecord;
  const contacts = presentContacts(r);
  const hijri = `${month}/${year} H`;

  const text = useMemo(() => {
    const lines = [
      `Data            : Gerhana Bulan Global (PERSIS Times)`,
      `Gerhana         : ${r.jenis} ${date} (${hijri})`,
      `Mag. Penumbra   : ${fixed(r.magnitudePenumbral, 4)}`,
      `Mag. Umbra      : ${fixed(r.magnitudeUmbral, 4)}`,
      `Durasi Penumbra : ${formatDuration(r.durasiPenumbral)}`,
      `Durasi Umbra    : ${formatDuration(r.durasiUmbral)}`,
      `Durasi Total    : ${formatDuration(r.durasiTotal)}`,
      ...(lunarKind(r.jenis) === "penumbral" ? [`Keterangan      : ${PENUMBRAL_NOTE}`] : []),
      ...(isFaintPenumbral(r) ? [`                  ${FAINT_PENUMBRAL_NOTE}`] : []),
      "",
      "Waktu Kontak (UT)",
      ...contacts.map((c) => {
        const t = formatJd(rec[c.key]);
        return `${c.label.padEnd(24)}${t.date.padEnd(28)}${t.time}`;
      }),
    ];
    const b = r.besselian;
    if (b) {
      lines.push("", `Elemen Besselian: T0 = ${b.t0} TD, ΔT = ${fixed(b.deltaT, 1)} s`);
      for (const [n, key] of BESSELIAN_ROWS) {
        lines.push(`${n.padEnd(4)}${(b[key] as number[]).map((v) => v.toFixed(7).padStart(16)).join("")}`);
      }
    }
    return lines.join("\n");
  }, [r, rec, contacts, date, hijri]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel
        title="Waktu Kontak (UT)"
        tools={
          <DownloadButtons
            filename={fileName("gerhana-bulan", date)}
            tables={() => lunarTables("Gerhana Bulan Global", [["Gerhana", `${date} (${id})`]], r, 0, false)}
            text={text}
          />
        }
      >
        <Rows
          rows={contacts.map((c) => {
            const t = formatJd(rec[c.key]);
            return [c.label, `${t.date} ${t.time}`];
          })}
        />
      </Panel>
      <div className="grid content-start gap-4">
        <Panel title="Parameter Gerhana">
          <Rows
            rows={[
              ["Jenis", LUNAR_KIND_LABELS[lunarKind(r.jenis)]],
              ["Magnitudo Penumbra", fixed(r.magnitudePenumbral, 4)],
              ["Magnitudo Umbra", fixed(r.magnitudeUmbral, 4)],
              ["Durasi Penumbra", formatDuration(r.durasiPenumbral)],
              ["Durasi Umbra", formatDuration(r.durasiUmbral)],
              ["Durasi Total", formatDuration(r.durasiTotal)],
            ]}
          />
        </Panel>
        <Panel title="Data Puncak Gerhana">
          <PeakEphemeris moon={r.moon} sun={r.sun} />
        </Panel>
      </div>
      {r.besselian && (
        <Panel className="lg:col-span-2" title={`Elemen Besselian · T0 ${r.besselian.t0}.00 TD · ΔT ${fixed(r.besselian.deltaT, 1)} s`}>
          <LunarBesselianTable b={r.besselian} />
        </Panel>
      )}
    </div>
  );
}

export function LunarInfoView() {
  return <LunarShell tab="info">{(ctx) => <GlobalInfo {...ctx} />}</LunarShell>;
}
