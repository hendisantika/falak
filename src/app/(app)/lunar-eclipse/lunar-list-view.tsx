"use client";

import {Table} from "@heroui/react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useMemo, useState} from "react";

import {formatDuration, formatJd} from "@/app/(app)/solar-eclipse/eclipse-shared";
import {CheckboxField, PageHeader, Panel, SelectField} from "@/components/ui";
import {YearNav} from "@/components/year-nav";
import {useCompute} from "@/lib/compute/use-compute";
import {hijriFromJdn, HIJRI_MONTHS, todayJdn} from "@/lib/hijri";
import {FAINT_PENUMBRAL_NOTE, isFaintPenumbral, isLunarVisible, LUNAR_KIND_LABELS, lunarDateRange, lunarKind, PENUMBRAL_NOTE} from "@/lib/lunar-eclipse";
import type {LunarKind} from "@/lib/lunar-eclipse";
import {queryNumber} from "@/lib/query";
import {useSettings} from "@/lib/settings";
import {tzMinutes} from "@/lib/tz";

const DMIN = 1;
const DMAX = 2000;
/** Rentang tahun Hijriah per halaman (default PERSIS Times: 3 tahun). */
const SPAN = 3;

const KIND_OPTIONS: {id: "all" | LunarKind; label: string}[] = [
  {id: "all", label: "Semua"},
  ...(Object.keys(LUNAR_KIND_LABELS) as LunarKind[]).map((k) => ({id: k, label: LUNAR_KIND_LABELS[k]})),
];

export function LunarListView() {
  const params = useSearchParams();
  const {location, criteria} = useSettings();
  const offset = tzMinutes(location);
  const [cy] = useState(() => hijriFromJdn(criteria, todayJdn(offset)).year);
  const y = Math.min(DMAX, Math.max(DMIN, Math.floor(queryNumber(params, "y") ?? cy)));
  const [kind, setKind] = useState<"all" | LunarKind>("all");
  const [onlyLocal, setOnlyLocal] = useState(false);

  // Hitungan gerhana beberapa tahun di Web Worker; format tampilan di sini.
  const observer = useMemo(
    () => ({lat: location.lat, lon: location.lon, height: location.height, offset: location.offset, timezone: location.timezone}),
    [location],
  );
  const {data: list} = useCompute("lunarList", y, y + SPAN - 1, observer);
  const rows = useMemo(
    () =>
      (list ?? []).map(({year, month, result, local}) => {
        return {
          id: `${year}-${month}`,
          year,
          month,
          kind: lunarKind(result.jenis),
          faint: isFaintPenumbral(result),
          dates: lunarDateRange(result),
          peak: formatJd(result.mx),
          magnitude: result.magnitudeUmbral && result.magnitudeUmbral > 0 ? result.magnitudeUmbral : result.magnitudePenumbral,
          umbral: !!(result.magnitudeUmbral && result.magnitudeUmbral > 0),
          totality: formatDuration(result.durasiTotal),
          local: local && isLunarVisible(local) ? {dates: lunarDateRange(local, offset)} : null,
        };
      }),
    [list, offset],
  );

  const shown = rows.filter((r) => (kind === "all" || r.kind === kind) && (!onlyLocal || r.local));

  return (
    <>
      <PageHeader title="Gerhana Bulan">
        <YearNav max={DMAX} min={DMIN} path="/lunar-eclipse" step={SPAN} value={y} />
      </PageHeader>
      <Panel
        title={`${y}–${y + SPAN - 1} H · ${list ? `${shown.length} gerhana` : "menghitung…"}`}
        tools={
          <div className="flex flex-wrap items-end gap-3">
            <SelectField className="w-52" label="Jenis" options={KIND_OPTIONS} value={kind} onChange={setKind} />
            <CheckboxField isSelected={onlyLocal} label={`Terlihat di ${location.name || "lokasi saya"}`} onChange={setOnlyLocal} />
          </div>
        }
      >
        {!list && <p className="mb-2 text-sm text-muted">Menghitung gerhana…</p>}
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label="Daftar gerhana bulan" className="min-w-[860px]">
              <Table.Header>
                <Table.Column isRowHeader>Bulan Hijriah</Table.Column>
                <Table.Column>Jenis</Table.Column>
                <Table.Column>Tanggal (UT)</Table.Column>
                <Table.Column>Puncak (UT)</Table.Column>
                <Table.Column className="text-right">Magnitudo</Table.Column>
                <Table.Column className="text-right">Durasi Total</Table.Column>
                <Table.Column>Di lokasi Anda</Table.Column>
              </Table.Header>
              <Table.Body>
                {shown.map((r) => (
                  <Table.Row key={r.id}>
                    <Table.Cell>
                      <Link className="font-medium text-link hover:underline" href={`/lunar-eclipse/${r.id}`}>
                        {HIJRI_MONTHS[r.month - 1]} {r.year} H
                      </Link>
                    </Table.Cell>
                    <Table.Cell>
                      {LUNAR_KIND_LABELS[r.kind]}
                      {r.kind === "penumbral" && <span className="block text-xs text-muted">tanpa ibadah gerhana*</span>}
                    </Table.Cell>
                    <Table.Cell>{r.dates}</Table.Cell>
                    <Table.Cell className="tabular-nums">{r.peak.time}</Table.Cell>
                    <Table.Cell className="text-right tabular-nums">
                      {r.magnitude?.toFixed(4) ?? "-"} <span className="text-xs text-muted">{r.umbral ? "umbra" : "penumbra"}</span>
                    </Table.Cell>
                    <Table.Cell className="text-right tabular-nums">{r.totality}</Table.Cell>
                    <Table.Cell>
                      {r.local ? (
                        <>
                          <Link className="text-link hover:underline" href={`/lunar-eclipse/${r.id}/local`}>
                            Terlihat · {r.local.dates}
                          </Link>
                          {r.faint && <span className="block text-xs text-muted">praktis tidak teramati**</span>}
                        </>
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
          Dihitung dengan LunarEclipseService (@persislabs/persis-times), sama dengan Gerhana Bulan Global & Lokal di PERSIS
          Times. &ldquo;Terlihat&rdquo; = Bulan di atas ufuk lokasi pada salah satu kontak.
        </p>
        <p className="mt-1 text-xs text-muted">* {PENUMBRAL_NOTE}</p>
        <p className="mt-1 text-xs text-muted">** {FAINT_PENUMBRAL_NOTE}</p>
      </Panel>
    </>
  );
}
