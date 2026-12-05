"use client";

import {Table} from "@heroui/react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useMemo, useState} from "react";

import {CheckboxField, PageHeader, Panel, SelectField} from "@/components/ui";
import {YearNav} from "@/components/year-nav";
import {useCompute} from "@/lib/compute/use-compute";
import {eclipseKind, isLocalVisible, KIND_LABELS} from "@/lib/eclipse";
import type {EclipseKind} from "@/lib/eclipse";
import {hijriFromJdn, HIJRI_MONTHS, todayJdn} from "@/lib/hijri";
import {queryNumber} from "@/lib/query";
import {useSettings} from "@/lib/settings";

import {formatDuration, formatJd} from "./eclipse-shared";
import {tzMinutes} from "@/lib/tz";

const DMIN = 1;
const DMAX = 2000;
/** Rentang tahun Hijriah per halaman (default PERSIS Times: 3 tahun). */
const SPAN = 3;

const KIND_OPTIONS: {id: "all" | EclipseKind; label: string}[] = [
  {id: "all", label: "Semua"},
  ...(Object.keys(KIND_LABELS) as EclipseKind[]).map((k) => ({id: k, label: KIND_LABELS[k]})),
];

export function EclipseListView() {
  const params = useSearchParams();
  const {location, criteria} = useSettings();
  const [cy] = useState(() => hijriFromJdn(criteria, todayJdn(tzMinutes(location))).year);
  const y = Math.min(DMAX, Math.max(DMIN, Math.floor(queryNumber(params, "y") ?? cy)));
  const [kind, setKind] = useState<"all" | EclipseKind>("all");
  const [onlyLocal, setOnlyLocal] = useState(false);

  // Hitungan gerhana beberapa tahun di Web Worker; format tampilan di sini.
  const observer = useMemo(
    () => ({lat: location.lat, lon: location.lon, height: location.height, offset: location.offset, timezone: location.timezone}),
    [location],
  );
  const {data: list} = useCompute("solarList", y, y + SPAN - 1, observer);
  const rows = useMemo(
    () =>
      (list ?? []).map(({year, month, result, local}) => {
        return {
          id: `${year}-${month}`,
          year,
          month,
          jenis: result.jenis ?? "-",
          kind: eclipseKind(result.jenis),
          peak: formatJd(result.mxUT),
          magnitude: result.magnitude,
          totality: formatDuration(result.durasiTotalitas),
          width: result.lebar,
          local: local && isLocalVisible(local) ? local : null,
        };
      }),
    [list],
  );

  const shown = rows.filter((r) => (kind === "all" || r.kind === kind) && (!onlyLocal || r.local));

  return (
    <>
      <PageHeader title="Gerhana Matahari">
        <YearNav max={DMAX} min={DMIN} path="/solar-eclipse" step={SPAN} value={y} />
      </PageHeader>
      <Panel
        title={`${y}–${y + SPAN - 1} H · ${list ? `${shown.length} gerhana` : "menghitung…"}`}
        tools={
          <div className="flex flex-wrap items-end gap-3">
            <SelectField className="w-48" label="Jenis" options={KIND_OPTIONS} value={kind} onChange={setKind} />
            <CheckboxField isSelected={onlyLocal} label={`Terlihat di ${location.name || "lokasi saya"}`} onChange={setOnlyLocal} />
          </div>
        }
      >
        {!list && <p className="mb-2 text-sm text-muted">Menghitung gerhana…</p>}
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label="Daftar gerhana matahari" className="min-w-[860px]">
              <Table.Header>
                <Table.Column isRowHeader>Bulan Hijriah</Table.Column>
                <Table.Column>Jenis</Table.Column>
                <Table.Column>Puncak (UT)</Table.Column>
                <Table.Column className="text-right">Magnitudo</Table.Column>
                <Table.Column className="text-right">Durasi Fase Sentral</Table.Column>
                <Table.Column className="text-right">Lebar Jalur</Table.Column>
                <Table.Column>Di lokasi Anda</Table.Column>
              </Table.Header>
              <Table.Body>
                {shown.map((r) => (
                  <Table.Row key={r.id}>
                    <Table.Cell>
                      <Link className="font-medium text-link hover:underline" href={`/solar-eclipse/${r.id}`}>
                        {HIJRI_MONTHS[r.month - 1]} {r.year} H
                      </Link>
                    </Table.Cell>
                    <Table.Cell>{r.jenis}</Table.Cell>
                    <Table.Cell>
                      {r.peak.date}, {r.peak.time}
                    </Table.Cell>
                    <Table.Cell className="text-right tabular-nums">{r.magnitude?.toFixed(4) ?? "-"}</Table.Cell>
                    <Table.Cell className="text-right tabular-nums">{r.totality}</Table.Cell>
                    <Table.Cell className="text-right tabular-nums">
                      {r.width && r.width > 0 ? `${r.width.toFixed(1)} km` : "-"}
                    </Table.Cell>
                    <Table.Cell>
                      {r.local ? (
                        <Link className="text-link hover:underline" href={`/solar-eclipse/${r.id}/local`}>
                          {KIND_LABELS[eclipseKind(r.local.jenis)]}, magnitudo {r.local.magnitude?.toFixed(4)}
                        </Link>
                      ) : (
                        <span className="text-muted">Tidak terlihat</span>
                      )}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
        <p className="mt-3 text-xs text-muted">
          Dihitung dengan SolarEclipseService (@persislabs/persis-times), sama dengan Gerhana Matahari Global & Lokal di
          PERSIS Times.
        </p>
      </Panel>
    </>
  );
}
