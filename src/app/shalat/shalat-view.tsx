"use client";

import {ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight} from "@gravity-ui/icons";
import {Table} from "@heroui/react";
import {useSearchParams} from "next/navigation";
import {useMemo, useState} from "react";

import {DownloadTextButton, NavLinks, PageHeader, Panel} from "@/components/ui";
import {Globe} from "@/lib/astro/horison";
import {padMiddle} from "@/lib/astro/time";
import moment from "@/lib/moment";
import {prayerSchedule} from "@/lib/prayer";
import {methodName, PRAYER_KEYS, PRAYER_LABELS} from "@/lib/prayer-options";
import {queryNumber, withQuery} from "@/lib/query";
import {useSettings} from "@/lib/settings";

export function ShalatView() {
  const params = useSearchParams();
  const {location, prayer} = useSettings();

  // "Hari ini" menurut zona waktu lokasi.
  const [nowMs] = useState(() => Date.now());
  const local = new Date(nowMs + (location.offset || 420) * 60_000);
  const today = {y: local.getUTCFullYear(), m: local.getUTCMonth() + 1, d: local.getUTCDate()};
  const y = Math.floor(queryNumber(params, "y") ?? today.y);
  const m = Math.min(12, Math.max(1, Math.floor(queryNumber(params, "m") ?? today.m)));
  const monthLabel = moment(new Date(y, m - 1, 1)).format("MMMM YYYY");

  const {rows, text, csv} = useMemo(() => {
    const last = new Date(y, m, 0).getDate();
    const rows = Array.from({length: last}, (_, i) => ({
      day: i + 1,
      times: prayerSchedule({year: y, month: m, day: i + 1}, location, prayer),
    }));

    const globe = Globe.fromLoc(location);
    const lokasi = location.name ? `${location.name} (${globe})` : String(globe);
    const metode = methodName(prayer);

    const head = [" Tanggal ", ...PRAYER_KEYS.map((k) => padMiddle(PRAYER_LABELS[k], 12))].join(" ");
    const garis = "*".repeat(head.length);
    const text = [
      `Data         : Waktu Shalat`,
      `Lokasi       : ${lokasi}`,
      `Bulan        : ${monthLabel}`,
      `Metode       : ${metode}`,
      garis,
      head,
      garis,
      ...rows.map((r) =>
        [`${r.day}  `.padStart(9, " "), ...r.times.map((t) => padMiddle(t.hhmm, 12))].join(" "),
      ),
    ].join("\n");

    const q = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = [
      "JADWAL WAKTU SALAT",
      `Bulan,${q(monthLabel)}`,
      `Lokasi,${q(lokasi)}`,
      `Metode,${q(metode)}`,
      "",
      ["Tanggal", ...PRAYER_KEYS.map((k) => PRAYER_LABELS[k])].join(","),
      ...rows.map((r) => [String(r.day).padStart(2, "0"), ...r.times.map((t) => t.hhmm)].map(q).join(",")),
    ].join("\n");

    return {rows, text, csv};
  }, [y, m, monthLabel, location, prayer]);

  const href = (yy: number, mm: number) => withQuery("/shalat", {y: yy, m: mm});
  const isThisMonth = y === today.y && m === today.m;

  return (
    <>
      <PageHeader title="Waktu Shalat" />
      <Panel
        title={
          <NavLinks
            links={[
              {href: href(y - 1, m), label: <ChevronsLeft />, title: "Tahun sebelumnya"},
              {href: m <= 1 ? href(y - 1, 12) : href(y, m - 1), label: <ChevronLeft />, title: "Bulan sebelumnya"},
              {href: href(y, m), label: monthLabel, active: true},
              {href: m >= 12 ? href(y + 1, 1) : href(y, m + 1), label: <ChevronRight />, title: "Bulan berikutnya"},
              {href: href(y + 1, m), label: <ChevronsRight />, title: "Tahun berikutnya"},
            ]}
          />
        }
        tools={
          <>
            <DownloadTextButton content={csv} filename={`waktu-shalat-${y}-${String(m).padStart(2, "0")}.csv`} label="CSV" />
            <DownloadTextButton content={text} filename={`waktu-shalat-${y}-${String(m).padStart(2, "0")}.txt`} label="TXT" />
          </>
        }
      >
        <p className="mb-3 text-sm text-muted">
          Lokasi {location.name || "koordinat kustom"}, metode {methodName(prayer)}.
        </p>
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label={`Jadwal waktu shalat ${monthLabel}`} className="min-w-[760px]">
              <Table.Header>
                <Table.Column isRowHeader>Tanggal</Table.Column>
                {PRAYER_KEYS.map((k) => (
                  <Table.Column key={k} className="text-center">
                    {PRAYER_LABELS[k]}
                  </Table.Column>
                ))}
              </Table.Header>
              <Table.Body>
                {rows.map((r) => {
                  const isToday = isThisMonth && r.day === today.d;
                  return (
                    <Table.Row key={r.day} className={isToday ? "bg-kuningan/15 font-semibold" : undefined}>
                      <Table.Cell>{String(r.day).padStart(2, "0")}</Table.Cell>
                      {r.times.map((t) => (
                        <Table.Cell key={t.key} className="text-center tabular-nums">
                          {t.hhmm}
                        </Table.Cell>
                      ))}
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </Panel>
    </>
  );
}
