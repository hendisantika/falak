"use client";

import {ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight} from "@gravity-ui/icons";
import {useSearchParams} from "next/navigation";
import {useMemo} from "react";

import {DownloadTextButton, NavLinks, Output, PageHeader, Panel} from "@/components/ui";
import {prayerTimes} from "@/lib/astro/data";
import type {PrayerName} from "@/lib/astro/data";
import {Globe, now} from "@/lib/astro/horison";
import {padMiddle} from "@/lib/astro/time";
import moment from "@/lib/moment";
import {queryNumber, withQuery} from "@/lib/query";
import {useSettings} from "@/lib/settings";

const LABELS: Record<PrayerName, string> = {
  subuh: "Subuh",
  terbit: "Terbit",
  dhuha: "Dhuha",
  dzuhur: "Dzuhur",
  ashar: "Ashar",
  maghrib: "Maghrib",
  isya: "Isya",
  tengah: "Tengah Malam",
  pertiga: "Pertiga Akhir",
};

export function ShalatView() {
  const params = useSearchParams();
  const {location, prayer} = useSettings();

  const today = now();
  const y = Math.floor(queryNumber(params, "y") ?? today.y);
  const m = Math.min(12, Math.max(1, Math.floor(queryNumber(params, "m") ?? today.m)));
  const monthLabel = moment(new Date(y, m - 1, 1)).format("MMMM YYYY");

  const output = useMemo(() => {
    const last = new Date(y, m, 0).getDate();
    const rows = [];
    for (let d = 1; d <= last; d++) {
      rows.push({day: d, times: prayerTimes(y, m, d, location, prayer)});
    }
    const timezone = location.offset || 420;
    const globe = Globe.fromLoc(location);

    let header = [" Tanggal "];
    rows[0].times.forEach((t) => header.push(padMiddle(LABELS[t.name], 15)));
    const line = header.join(" ");
    const garis = "*".repeat(line.length);
    header = [
      `Data         : Waktu Shalat`,
      `Lokasi       : ${location.name ? location.name + " (" + globe + ")" : globe}`,
      `Bulan        : ${moment(new Date(y, m - 1, 1)).format("MMMM YYYY")}`,
      garis,
      line,
      garis,
    ];
    const body = rows.map((row) =>
      [
        `${row.day}  `.padStart(9, " "),
        ...row.times.map((t) =>
          moment(t.time).utcOffset(timezone).format("HH:mm   ").padStart(15, " "),
        ),
      ].join(" "),
    );
    return header.join("\n") + "\n" + body.join("\n");
  }, [y, m, location, prayer]);

  const href = (yy: number, mm: number) => withQuery("/shalat", {y: yy, m: mm});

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
        tools={<DownloadTextButton content={output} filename="waktu-shalat.txt" />}
      >
        <Output>{output}</Output>
      </Panel>
    </>
  );
}
