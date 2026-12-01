"use client";

import {Table} from "@heroui/react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useMemo} from "react";

import {PageHeader, Panel} from "@/components/ui";
import {YearNav} from "@/components/year-nav";
import {EclipseDecade} from "@/lib/astro/solar-eclipse";
import {jdToDate} from "@/lib/astro/time";
import moment from "@/lib/moment";
import {queryNumber} from "@/lib/query";

import {ECLIPSE_TYPES} from "./eclipse-shared";
import type {EclipseInfo} from "./eclipse-shared";

const DMIN = 1900;
const DMAX = 2100;

export function EclipseListView() {
  const params = useSearchParams();
  const y = queryNumber(params, "y") ?? new Date().getFullYear();
  const decade = Math.min(DMAX, Math.max(DMIN, Math.floor(y / 10) * 10));

  const rows = useMemo(() => {
    const ed = new EclipseDecade(decade) as {rows: {info: () => EclipseInfo}[]};
    return ed.rows.map((e) => {
      const info = e.info();
      const date = jdToDate(info.jdeMax - info.deltaT / 86400);
      return {
        k: info.k,
        date: info.date,
        time: moment(date).utc().format("dddd, D MMMM YYYY, HH:mm:ss [UT]"),
        type: ECLIPSE_TYPES[info.type],
        gamma: info.distance,
      };
    });
  }, [decade]);

  return (
    <>
      <PageHeader title="Gerhana Matahari">
        <YearNav first={DMIN} last={DMAX} max={DMAX} min={DMIN} path="/solar-eclipse" step={10} value={decade} />
      </PageHeader>
      <Panel title={`Dekade ${decade}–${decade + 9}`}>
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label="Daftar gerhana matahari" className="min-w-[640px]">
              <Table.Header>
                <Table.Column isRowHeader>Lunasi</Table.Column>
                <Table.Column>Tanggal (puncak)</Table.Column>
                <Table.Column>Tipe</Table.Column>
                <Table.Column className="text-right">Gamma</Table.Column>
              </Table.Header>
              <Table.Body>
                {rows.map((row) => (
                  <Table.Row key={row.date}>
                    <Table.Cell>
                      <Link className="font-medium text-link hover:underline" href={`/solar-eclipse/${row.date}`}>
                        {row.k}
                      </Link>
                    </Table.Cell>
                    <Table.Cell>{row.time}</Table.Cell>
                    <Table.Cell>{row.type}</Table.Cell>
                    <Table.Cell className="text-right tabular-nums">{row.gamma.toFixed(8)}</Table.Cell>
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
