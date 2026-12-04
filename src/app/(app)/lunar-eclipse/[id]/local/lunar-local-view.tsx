"use client";

import {useMemo} from "react";

import {formatDuration, formatJd} from "@/app/(app)/solar-eclipse/eclipse-shared";
import {PeakEphemeris, Rows} from "@/app/(app)/solar-eclipse/[date]/eclipse-info-view";
import {DownloadButtons, Panel} from "@/components/ui";
import {fileName, placeSlug} from "@/lib/export";
import {isLunarVisible, localLunar, LUNAR_KIND_LABELS, lunarKind} from "@/lib/lunar-eclipse";
import {useSettings} from "@/lib/settings";

import {fixed, LunarBesselianTable, lunarTables, presentContacts} from "../lunar-info-view";
import {LunarShell} from "../lunar-shell";
import type {LunarContext} from "../lunar-shell";
import {hijriDayMs, tzMinutes} from "@/lib/tz";

type AnyRecord = Record<string, number | null | undefined>;

function zoneLabel(offset: number) {
  const names: Record<number, string> = {420: "WIB", 480: "WITA", 540: "WIT"};
  return names[offset] ?? `UTC${offset >= 0 ? "+" : "−"}${Math.abs(offset) / 60}`;
}

function LocalInfo({year, month, date}: LunarContext) {
  const {location} = useSettings();
  // Offset pada tanggal peristiwa (zona ber-DST bisa berbeda dengan hari ini).
  const offset = tzMinutes(location, hijriDayMs(year, month, 14));
  const zone = zoneLabel(offset);
  const r = useMemo(() => localLunar(year, month, location), [year, month, location]);
  const place = location.name || `${location.lat}, ${location.lon}`;

  if (!r) {
    return (
      <Panel title="Gerhana Lokal">
        <p className="text-muted">Data gerhana lokal untuk {place} tidak tersedia.</p>
      </Panel>
    );
  }

  const rec = r as unknown as AnyRecord;
  const contacts = presentContacts(r);
  const visible = isLunarVisible(r);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {!visible && (
        <p className="rounded-xl bg-warning-soft px-4 py-3 text-sm lg:col-span-2">
          Bulan berada di bawah ufuk {place} sepanjang gerhana, sehingga gerhana ini tidak dapat diamati.
        </p>
      )}
      <Panel
        title={`Waktu Kontak (${zone}) · ${place}`}
        tools={
          <DownloadButtons
            filename={fileName("gerhana-bulan", date, placeSlug(location))}
            tables={() =>
              lunarTables(
                "Gerhana Bulan Lokal",
                [
                  ["Lokasi", `${place} (${location.lat}, ${location.lon}, ${location.height || 0} m)`],
                  ["Zona waktu", zone],
                  ["Terlihat", visible ? "Ya" : "Tidak"],
                ],
                r,
                offset,
                true,
              )
            }
          />
        }
      >
        <Rows
          rows={contacts.map((c) => {
            const t = formatJd(rec[c.key], offset);
            return [c.label, `${t.date} ${t.time}`];
          })}
        />
      </Panel>
      <Panel title="Parameter Gerhana">
        <Rows
          rows={[
            ["Jenis", LUNAR_KIND_LABELS[lunarKind(r.jenis)]],
            ["Magnitudo Penumbra", fixed(r.magnitudePenumbral, 4)],
            ["Magnitudo Umbra", fixed(r.magnitudeUmbral, 4)],
            ["Radius Penumbra", r.radiusPenumbral != null ? `${r.radiusPenumbral.toFixed(4)}°` : "-"],
            ["Radius Umbra", r.radiusUmbral != null ? `${r.radiusUmbral.toFixed(4)}°` : "-"],
            ["Durasi Penumbra", formatDuration(r.durasiPenumbral)],
            ["Durasi Umbra", formatDuration(r.durasiUmbral)],
            ["Durasi Total", formatDuration(r.durasiTotal)],
          ]}
        />
      </Panel>
      <Panel title="Azimuth & Altitude Bulan">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1 pr-3 font-medium">Fase</th>
                <th className="py-1 pr-3 text-right font-medium">Azimuth</th>
                <th className="py-1 text-right font-medium">Altitude</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((c) => {
                const alt = rec[c.alt];
                return (
                  <tr key={c.key} className="border-t border-separator font-mono tabular-nums">
                    <td className="py-1 pr-3 font-sans">{c.label}</td>
                    <td className="py-1 pr-3 text-right">{fixed(rec[c.azm], 2)}°</td>
                    <td className={"py-1 text-right " + (typeof alt === "number" && alt < 0 ? "text-muted" : "")}>
                      {fixed(alt, 2)}°
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">Positif = di atas ufuk • Negatif = di bawah ufuk.</p>
      </Panel>
      <Panel title="Data Puncak Gerhana">
        <PeakEphemeris moon={r.moon} sun={r.sun} />
      </Panel>
      {r.besselian && (
        <Panel className="lg:col-span-2" title={`Elemen Besselian · T0 ${r.besselian.t0}.00 TD · ΔT ${fixed(r.besselian.deltaT, 1)} s`}>
          <LunarBesselianTable b={r.besselian} />
        </Panel>
      )}
    </div>
  );
}

export function LunarLocalView() {
  return <LunarShell tab="local">{(ctx) => <LocalInfo {...ctx} />}</LunarShell>;
}
