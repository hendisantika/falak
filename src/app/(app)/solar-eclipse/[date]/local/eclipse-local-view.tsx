"use client";

import {useMemo, useState} from "react";

import {Panel} from "@/components/ui";
import {centralDurationLabel, isLocalVisible, localEclipse} from "@/lib/eclipse";
import {useSettings} from "@/lib/settings";

import {formatDuration, formatJd} from "../../eclipse-shared";
import type {TimeScale} from "../../eclipse-shared";
import {BesselianTable, PeakEphemeris, Rows, ScaleSwitch} from "../eclipse-info-view";
import {EclipseShell} from "../eclipse-shell";
import type {EclipseContext} from "../eclipse-shell";
import {hijriDayMs, tzMinutes} from "@/lib/tz";

type Contact = "u1" | "u2" | "mx" | "u3" | "u4";

const CONTACTS: {key: Contact; label: string; az: string; alt: string}[] = [
  {key: "u1", label: "C1 · Gerhana mulai", az: "azmU1", alt: "altU1"},
  {key: "u2", label: "C2 · Totalitas/cincin mulai", az: "azmU2", alt: "altU2"},
  {key: "mx", label: "MX · Puncak gerhana", az: "azmMx", alt: "altMx"},
  {key: "u3", label: "C3 · Totalitas/cincin akhir", az: "azmU3", alt: "altU3"},
  {key: "u4", label: "C4 · Gerhana akhir", az: "azmU4", alt: "altU4"},
];

type AnyRecord = Record<string, number | null | undefined>;

function fixed(v: number | null | undefined, n: number) {
  return v === null || v === undefined || !Number.isFinite(v) ? "-" : v.toFixed(n);
}

function LocalInfo({year, month}: EclipseContext) {
  const {location} = useSettings();
  const [scale, setScale] = useState<TimeScale>("UT");
  const r = useMemo(() => localEclipse(year, month, location), [year, month, location]);
  const place = location.name || `${location.lat}, ${location.lon}`;

  if (!r) {
    return (
      <Panel title="Gerhana Lokal">
        <p className="text-muted">Gerhana ini tidak melintasi {place}.</p>
      </Panel>
    );
  }

  const rec = r as unknown as AnyRecord;
  const contacts = CONTACTS.filter((c) => rec[`${c.key}TD`] != null);
  const visible = isLocalVisible(r);
  // Offset pada tanggal peristiwa (zona ber-DST bisa berbeda dengan hari ini).
  const offset = tzMinutes(location, hijriDayMs(year, month, 1));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {!visible && (
        <p className="rounded-xl bg-warning-soft px-4 py-3 text-sm lg:col-span-2">
          Gerhana terjadi saat Matahari di bawah ufuk {place}, sehingga tidak dapat diamati.
        </p>
      )}
      <Panel title={`Waktu Kontak · ${place}`} tools={<ScaleSwitch value={scale} onChange={setScale} />}>
        <Rows
          rows={contacts.map((c) => {
            const jd = rec[`${c.key}${scale}`];
            const t = formatJd(jd);
            const local = scale === "UT" ? formatJd(jd, offset).time : null;
            return [c.label, `${t.date} ${t.time} ${scale}${local ? ` (${local} lokal)` : ""}`];
          })}
        />
      </Panel>
      <Panel title="Parameter Gerhana">
        <Rows
          rows={[
            ["Jenis", r.jenis],
            ["Magnitudo", fixed(r.magnitude, 4)],
            ["Obskurasi", r.obscuration != null ? `${r.obscuration.toFixed(2)}%` : "-"],
            ["Durasi Gerhana", formatDuration(r.durasiGerhana)],
            [centralDurationLabel(r.jenis), formatDuration(r.durasiTotalitas)],
          ]}
        />
      </Panel>
      <Panel title="Azimuth & Altitude Matahari">
        <Rows
          rows={contacts.map((c) => {
            const alt = rec[c.alt];
            return [
              c.label,
              `Az ${fixed(rec[c.az], 2)}° · Alt ${fixed(alt, 2)}° ${typeof alt === "number" ? (alt > 0 ? "↑" : "↓") : ""}`,
            ];
          })}
        />
        <p className="mt-2 text-xs text-muted">Altitude positif = di atas ufuk, negatif = di bawah ufuk.</p>
      </Panel>
      <Panel title="Data Puncak Gerhana">
        <PeakEphemeris moon={r.moonEphemeris} sun={r.sunEphemeris} />
      </Panel>
      {r.besselian && (
        <Panel className="lg:col-span-2" title={`Elemen Besselian · T0 ${r.besselian.t0}.00 TD · ΔT ${fixed(r.besselian.deltaT, 1)} s`}>
          <BesselianTable b={r.besselian} />
        </Panel>
      )}
    </div>
  );
}

export function EclipseLocalView() {
  return <EclipseShell tab="local">{(ctx) => <LocalInfo {...ctx} />}</EclipseShell>;
}
