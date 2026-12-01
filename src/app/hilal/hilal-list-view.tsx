"use client";

import {Table} from "@heroui/react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useMemo} from "react";

import {PageHeader, Panel} from "@/components/ui";
import {YearNav} from "@/components/year-nav";
import {currentMonth, MONTHS, moonPhases} from "@/lib/astro/hijriyah";
import {jdToDate} from "@/lib/astro/time";
import moment from "@/lib/moment";
import {queryNumber} from "@/lib/query";

const DMIN = 1;
const DMAX = 2000;

type PhaseRow = {y: number; m: number; deltaT: number; phases: number[]};

export function HilalListView() {
  const params = useSearchParams();
  const [cy] = currentMonth() as number[];
  const y = Math.min(DMAX, Math.max(DMIN, Math.floor(queryNumber(params, "y") ?? cy)));

  const rows = useMemo(
    () =>
      (moonPhases(y) as PhaseRow[]).map((row) => {
        const dt = row.deltaT / 86400;
        return {
          ...row,
          name: MONTHS[row.m - 1].name,
          href: `/hilal/${row.y}-${row.m}`,
          times: row.phases.map((v) => moment(jdToDate(v - dt)).utc().format("D MMM YYYY, HH:mm:ss [UT]")),
        };
      }),
    [y],
  );

  return (
    <>
      <PageHeader title="Hilal">
        <YearNav max={DMAX} min={DMIN} path="/hilal" value={y} />
      </PageHeader>
      <Panel title={`Fase Bulan Tahun ${y} H`}>
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label="Fase bulan" className="min-w-[720px]">
              <Table.Header>
                <Table.Column isRowHeader>No</Table.Column>
                <Table.Column>Bulan</Table.Column>
                <Table.Column>Konjungsi</Table.Column>
                <Table.Column>Kuarter Pertama</Table.Column>
                <Table.Column>Purnama</Table.Column>
                <Table.Column>Kuarter Ketiga</Table.Column>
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
