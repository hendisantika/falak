"use client";

import {Table} from "@heroui/react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useMemo, useState} from "react";

import {PageHeader, Panel} from "@/components/ui";
import {YearNav} from "@/components/year-nav";
import {jdToDate} from "@/lib/astro/time";
import {hijriFromJdn, HIJRI_MONTHS, todayJdn} from "@/lib/hijri";
import {lunationPhases} from "@/lib/hilal";
import moment from "@/lib/moment";
import {queryNumber} from "@/lib/query";
import {useSettings} from "@/lib/settings";

const DMIN = 1;
const DMAX = 2000;

/** Label zona waktu, mis. 420 → "UTC+7". */
export function zoneLabel(offset: number): string {
  const h = offset / 60;
  return `UTC${h >= 0 ? "+" : ""}${h}`;
}

export function HilalListView() {
  const params = useSearchParams();
  const {location, criteria} = useSettings();
  const offset = location.offset || 420;
  const [cy] = useState(() => hijriFromJdn(criteria, todayJdn(offset)).year);
  const y = Math.min(DMAX, Math.max(DMIN, Math.floor(queryNumber(params, "y") ?? cy)));

  const rows = useMemo(
    () =>
      Array.from({length: 12}, (_, i) => {
        const m = i + 1;
        return {
          m,
          name: HIJRI_MONTHS[i],
          href: `/hilal/${y}-${m}`,
          // Dibulatkan ke menit terdekat, seperti halaman Phase Bulan PERSIS Times.
          times: lunationPhases(y, m).map((jd) =>
            moment(jdToDate(jd).getTime() + 30_000)
              .utcOffset(offset)
              .format("ddd, D MMM YYYY, HH:mm"),
          ),
        };
      }),
    [y, offset],
  );

  return (
    <>
      <PageHeader title="Hilal">
        <YearNav max={DMAX} min={DMIN} path="/hilal" value={y} />
      </PageHeader>
      <Panel title={`Fase Bulan Tahun ${y} H (${zoneLabel(offset)})`}>
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label="Fase bulan" className="min-w-[720px]">
              <Table.Header>
                <Table.Column isRowHeader>No</Table.Column>
                <Table.Column>Bulan</Table.Column>
                <Table.Column>Ijtimak (Bulan Baru)</Table.Column>
                <Table.Column>Kuartir Pertama</Table.Column>
                <Table.Column>Bulan Purnama</Table.Column>
                <Table.Column>Kuartir Akhir</Table.Column>
              </Table.Header>
              <Table.Body>
                {rows.map((row) => (
                  <Table.Row key={row.m}>
                    <Table.Cell>{row.m}</Table.Cell>
                    <Table.Cell>
                      <Link className="font-medium text-link hover:underline" href={row.href}>
                        {row.name} {y}
                      </Link>
                    </Table.Cell>
                    {row.times.map((t, i) => (
                      <Table.Cell key={i}>{t}</Table.Cell>
                    ))}
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </Panel>
    </>
  );
}
