"use client";

import {ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight} from "@gravity-ui/icons";
import {Table} from "@heroui/react";
import {useSearchParams} from "next/navigation";
import {useMemo, useState} from "react";

import {DownloadButtons, NavLinks, PageHeader, Panel, SelectField} from "@/components/ui";
import {YearNav} from "@/components/year-nav";
import {dms, jdToDate} from "@/lib/astro/time";
import moment from "@/lib/moment";
import {useCompute, useComputeEach} from "@/lib/compute/use-compute";
import {QIBLA_METHODS, qiblaDirections, shadowMonth} from "@/lib/qibla";
import {fileName, placeSlug} from "@/lib/export";
import type {ExportTable} from "@/lib/export";
import type {QiblaEventResult, QiblaMethod, ShadowTime} from "@/lib/qibla";
import {queryNumber, withQuery} from "@/lib/query";
import {useSettings} from "@/lib/settings";

import {QiblaMap} from "./qibla-map";
import {tzHours} from "@/lib/tz";

/** Rentang tahun tabel rashdul & antipoda. */
const SPAN = 5;

function hoursToTime(h: number) {
  const s = Math.round(h * 3600);
  const hh = Math.floor(s / 3600) % 24;
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return [hh, mm, ss].map((v) => String(v).padStart(2, "0")).join(":");
}

function eventDate(e: QiblaEventResult, tz: number) {
  return moment(jdToDate(e.jd + tz / 24)).utc();
}

function tzLabel(tz: number) {
  const names: Record<number, string> = {7: "WIB", 8: "WITA", 9: "WIT"};
  return names[tz] ?? `UTC${tz >= 0 ? "+" : "−"}${Math.abs(tz)}`;
}

function Compass({azimuth}: {azimuth: number}) {
  const ticks = Array.from({length: 72}, (_, i) => i * 5);
  return (
    <svg aria-label={`Arah kiblat ${azimuth.toFixed(2)}° dari utara`} className="mx-auto w-full max-w-64" role="img" viewBox="-110 -110 220 220">
      <circle className="fill-default/40 stroke-separator" r="100" strokeWidth="1" />
      {ticks.map((t) => (
        <line
          key={t}
          className="stroke-muted"
          strokeWidth={t % 90 === 0 ? 2 : t % 30 === 0 ? 1.2 : 0.6}
          transform={`rotate(${t})`}
          x1="0"
          x2="0"
          y1="-100"
          y2={t % 30 === 0 ? -88 : -94}
        />
      ))}
      {(["U", "T", "S", "B"] as const).map((c, i) => (
        <text
          key={c}
          className={c === "U" ? "fill-danger font-bold" : "fill-foreground"}
          dominantBaseline="central"
          fontSize="13"
          textAnchor="middle"
          x={78 * Math.sin((i * Math.PI) / 2)}
          y={-78 * Math.cos((i * Math.PI) / 2)}
        >
          {c}
        </text>
      ))}
      <g transform={`rotate(${azimuth})`}>
        <line className="stroke-accent" strokeLinecap="round" strokeWidth="4" x1="0" x2="0" y1="18" y2="-62" />
        <path className="fill-accent" d="M0 -74 L8 -58 L-8 -58 Z" />
        <rect className="fill-foreground" height="12" transform="rotate(0)" width="12" x="-6" y="-92" />
        <rect className="fill-kuningan" height="2" width="12" x="-6" y="-89" />
      </g>
      <circle className="fill-foreground" r="4" />
    </svg>
  );
}

function ShadowCell({s}: {s: ShadowTime | null}) {
  if (!s) {
    return <span className="text-muted">-</span>;
  }
  return s.sunUp ? (
    <span>{hoursToTime(s.hours)}</span>
  ) : (
    <span className="text-muted line-through decoration-muted/60" title="Matahari di bawah ufuk">
      {hoursToTime(s.hours)}
    </span>
  );
}

function EventCell({e, tz}: {e: QiblaEventResult; tz: number}) {
  return (
    <div className="leading-tight">
      <div>{eventDate(e, tz).format("D MMMM YYYY")}</div>
      <div className="text-xs text-muted tabular-nums">
        {hoursToTime(e.jamDes)} {tzLabel(tz)}
      </div>
    </div>
  );
}

function MoonRashdul({year, tz}: {year: number; tz: number}) {
  // ±0,4 detik hitungan Bulan: dijalankan di Web Worker agar halaman tetap responsif.
  const {data: events, error} = useCompute("moonRashdul", year, tz);

  if (error) {
    return <p className="text-sm text-red-600">Gagal menghitung rashdul kiblat Bulan: {error}</p>;
  }
  if (!events) {
    return <p className="text-sm text-muted">Menghitung rashdul kiblat Bulan {year}…</p>;
  }
  if (events.length === 0) {
    return <p className="text-sm text-muted">Tidak ada peristiwa pada {year}.</p>;
  }
  return (
    <Table>
      <Table.ScrollContainer>
        <Table.Content aria-label={`Rashdul kiblat Bulan ${year}`} className="min-w-[480px]">
          <Table.Header>
            <Table.Column isRowHeader>Tanggal</Table.Column>
            <Table.Column className="text-center">Jam ({tzLabel(tz)})</Table.Column>
            <Table.Column className="text-right">Deklinasi Bulan</Table.Column>
            <Table.Column className="text-right">Tinggi di Makkah</Table.Column>
          </Table.Header>
          <Table.Body>
            {events.map((e) => (
              <Table.Row key={e.jd}>
                <Table.Cell>{eventDate(e, tz).format("dddd, D MMMM YYYY")}</Table.Cell>
                <Table.Cell className="text-center tabular-nums">{hoursToTime(e.jamDes)}</Table.Cell>
                <Table.Cell className="text-right tabular-nums">{dms(e.deklinasi, 2)}</Table.Cell>
                <Table.Cell className="text-right tabular-nums">{dms(e.tinggi, 2)}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}

export function QiblaView() {
  const params = useSearchParams();
  const {location} = useSettings();
  const [method, setMethod] = useState<QiblaMethod>("spherical");

  const tz = tzHours(location);
  const [nowMs] = useState(() => Date.now());
  const local = new Date(nowMs + tz * 3_600_000);
  const today = {y: local.getUTCFullYear(), m: local.getUTCMonth() + 1, d: local.getUTCDate()};
  const y = Math.floor(queryNumber(params, "y") ?? today.y);
  const m = Math.min(12, Math.max(1, Math.floor(queryNumber(params, "m") ?? today.m)));
  const monthLabel = moment(new Date(y, m - 1, 1)).format("MMMM YYYY");
  const place = location.name || `${location.lat}, ${location.lon}`;

  const directions = useMemo(() => qiblaDirections(location), [location]);
  const current = directions.find((d) => d.method === method)!;
  const methodLabel = QIBLA_METHODS.find((x) => x.id === method)!.label;

  const shadows = useMemo(() => shadowMonth(y, m, location, tz, method), [y, m, location, tz, method]);
  // Rashdul & antipoda dihitung per tahun di pool Web Worker; tiap baris tampil begitu tahunnya selesai.
  const years = Array.from({length: SPAN}, (_, i) => y + i);
  const perYear = useComputeEach(
    "yearEvents",
    years.map((yy) => [yy, yy, tz] as [number, number, number]),
  );
  const events = perYear.flatMap((r) => r ?? []);
  const yearsPending = perYear.some((r) => r === null);

  const tables = (): ExportTable[] => {
    const cell = (s: ShadowTime | null) => (s ? `${hoursToTime(s.hours)}${s.sunUp ? "" : " (malam)"}` : "-");
    const ev = (e: QiblaEventResult) => `${eventDate(e, tz).format("YYYY-MM-DD")} ${hoursToTime(e.jamDes)}`;
    return [
      {
        name: "Bayangan Arah Kiblat",
        meta: [
          ["Bulan", monthLabel],
          ["Lokasi", `${place} (${location.lat}, ${location.lon})`],
          ["Metode", methodLabel],
          ["Arah kiblat (dari utara)", dms(current.azimuth, 2)],
        ],
        header: ["Tanggal", `Bayangan 1 (${tzLabel(tz)})`, `Bayangan 2 (${tzLabel(tz)})`],
        rows: shadows.map((r) => [String(r.day).padStart(2, "0"), cell(r.shadows[0]), cell(r.shadows[1])]),
      },
      {
        name: "Arah & Jarak",
        header: ["Metode", "Azimut (U-T)", "Azimut (desimal)", "Jarak (km)"],
        rows: directions.map((d) => [
          QIBLA_METHODS.find((x) => x.id === d.method)!.label,
          dms(d.azimuth, 2),
          Number(d.azimuth.toFixed(6)),
          Number(d.distanceKm.toFixed(3)),
        ]),
      },
      {
        name: "Rashdul & Antipoda",
        meta: [["Zona waktu", tzLabel(tz)]],
        header: ["Tahun", "Rashdul Kiblat I", "Rashdul Kiblat II", "Antipoda I", "Antipoda II"],
        rows: events.map((e) => [e.year, ...[...e.rashdul, ...e.antipoda].map(ev)]),
      },
    ];
  };

  const href = (yy: number, mm: number) => withQuery("/qibla", {y: yy, m: mm});
  const isThisMonth = y === today.y && m === today.m;
  const todayShadow = isThisMonth ? shadows[today.d - 1] : null;

  return (
    <>
      <PageHeader title="Arah Kiblat" />
      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Panel
          title={`Arah Kiblat · ${place}`}
          tools={
            <SelectField
              className="w-40"
              label="Metode"
              options={QIBLA_METHODS.map((x) => ({id: x.id, label: x.label}))}
              value={method}
              onChange={setMethod}
            />
          }
        >
          <Compass azimuth={current.azimuth} />
          <p className="mt-3 text-center text-2xl font-semibold tabular-nums">{dms(current.azimuth, 2)}</p>
          <p className="text-center text-sm text-muted">
            dari utara sejati searah jarum jam · {dms(current.azimuth - 270, 2)} dari barat ke utara
          </p>
          {todayShadow && (
            <p className="mt-3 rounded-xl bg-kuningan/15 px-4 py-2 text-center text-sm">
              Bayangan benda tegak hari ini searah kiblat pukul{" "}
              {todayShadow.shadows
                .filter((s): s is ShadowTime => !!s && s.sunUp)
                .map((s) => `${hoursToTime(s.hours)} ${tzLabel(tz)}`)
                .join(" dan ") || "— (tidak terjadi saat siang)"}
              .
            </p>
          )}
        </Panel>
        <Panel title="Arah & Jarak ke Ka'bah">
          <Table>
            <Table.ScrollContainer>
              <Table.Content aria-label="Arah dan jarak kiblat per metode" className="min-w-[420px]">
                <Table.Header>
                  <Table.Column isRowHeader>Metode</Table.Column>
                  <Table.Column className="text-right">Azimut (U–T)</Table.Column>
                  <Table.Column className="text-right">Jarak</Table.Column>
                </Table.Header>
                <Table.Body>
                  {directions.map((d) => (
                    <Table.Row key={d.method} className={d.method === method ? "bg-kuningan/15 font-semibold" : undefined}>
                      <Table.Cell>{QIBLA_METHODS.find((x) => x.id === d.method)!.label}</Table.Cell>
                      <Table.Cell className="text-right tabular-nums">{dms(d.azimuth, 2)}</Table.Cell>
                      <Table.Cell className="text-right tabular-nums">
                        {d.distanceKm.toLocaleString("id-ID", {maximumFractionDigits: 3})} km
                        {d.method === "vincenty" && <span className="block text-xs font-normal text-muted">jarak acuan</span>}
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Content>
            </Table.ScrollContainer>
          </Table>
          <dl className="mt-3 space-y-1 text-sm text-muted">
            {QIBLA_METHODS.map((x) => (
              <div key={x.id}>
                <dt className="inline font-medium text-foreground">{x.label}:</dt> <dd className="inline">{x.description}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-muted">
            Jarak acuan adalah Vincenty (geodesik WGS84). Jarak Spherical memakai jari-jari rata-rata 6.371 km; PERSIS Times
            memakai jari-jari ekuator 6.378,137 km sehingga angkanya ±0,1% lebih panjang.
          </p>
          <p className="mt-1 text-xs text-muted">Ka&apos;bah: 21° 25′ 21,02″ LU, 39° 49′ 34,27″ BT.</p>
        </Panel>
      </div>

      <Panel className="mb-4" title="Peta Kiblat">
        <QiblaMap azimuth={current.azimuth} lat={location.lat} lon={location.lon} place={place} />
      </Panel>

      <Panel
        className="mb-4"
        title={
          <NavLinks
            links={[
              {href: href(y - 1, m), label: <ChevronsLeft />, title: "Tahun sebelumnya"},
              {href: m <= 1 ? href(y - 1, 12) : href(y, m - 1), label: <ChevronLeft />, title: "Bulan sebelumnya"},
              {href: href(y, m), label: `Bayangan Kiblat · ${monthLabel}`, active: true},
              {href: m >= 12 ? href(y + 1, 1) : href(y, m + 1), label: <ChevronRight />, title: "Bulan berikutnya"},
              {href: href(y + 1, m), label: <ChevronsRight />, title: "Tahun berikutnya"},
            ]}
          />
        }
        tools={<DownloadButtons filename={fileName("arah-kiblat", `${y}-${String(m).padStart(2, "0")}`, placeSlug(location), method)} tables={tables} />}
      >
        <p className="mb-3 text-sm text-muted">
          Pada jam berikut bayangan benda tegak lurus menunjuk tepat ke arah kiblat (metode {methodLabel}). Jam yang dicoret
          terjadi saat Matahari di bawah ufuk.
        </p>
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label={`Bayangan kiblat ${monthLabel}`} className="min-w-[360px]">
              <Table.Header>
                <Table.Column isRowHeader>Tanggal</Table.Column>
                <Table.Column className="text-center">Bayangan 1 ({tzLabel(tz)})</Table.Column>
                <Table.Column className="text-center">Bayangan 2 ({tzLabel(tz)})</Table.Column>
              </Table.Header>
              <Table.Body>
                {shadows.map((r) => (
                  <Table.Row key={r.day} className={isThisMonth && r.day === today.d ? "bg-kuningan/15 font-semibold" : undefined}>
                    <Table.Cell>{moment(new Date(y, m - 1, r.day)).format("ddd, DD")}</Table.Cell>
                    <Table.Cell className="text-center tabular-nums">
                      <ShadowCell s={r.shadows[0]} />
                    </Table.Cell>
                    <Table.Cell className="text-center tabular-nums">
                      <ShadowCell s={r.shadows[1]} />
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </Panel>

      <Panel
        className="mb-4"
        title={`Rashdul Kiblat & Antipoda Ka'bah · ${y}–${y + SPAN - 1}`}
        tools={<YearNav path="/qibla" step={1} value={y} />}
      >
        <p className="mb-3 text-sm text-muted">
          Rashdul kiblat: Matahari tepat di atas Ka&apos;bah, sehingga bayangan benda tegak di mana pun (yang sedang siang)
          membelakangi kiblat. Antipoda: Matahari di atas titik kebalikan Ka&apos;bah, bayangan menunjuk ke kiblat.
        </p>
        {yearsPending && <p className="mb-2 text-sm text-muted">Menghitung rashdul kiblat & antipoda…</p>}
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label="Rashdul kiblat dan antipoda" className="min-w-[760px]">
              <Table.Header>
                <Table.Column isRowHeader>Tahun</Table.Column>
                <Table.Column>Rashdul Kiblat I</Table.Column>
                <Table.Column>Rashdul Kiblat II</Table.Column>
                <Table.Column>Antipoda I</Table.Column>
                <Table.Column>Antipoda II</Table.Column>
              </Table.Header>
              <Table.Body>
                {years.map((yy, i) => {
                  const e = perYear[i]?.[0];
                  return (
                    <Table.Row key={yy}>
                      <Table.Cell className="font-medium">{yy}</Table.Cell>
                      {[0, 1, 2, 3].map((j) => (
                        <Table.Cell key={j}>
                          {e ? (
                            <EventCell e={[...e.rashdul, ...e.antipoda][j]!} tz={tz} />
                          ) : (
                            <span className="text-sm text-muted">{perYear[i] === null ? "Menghitung…" : "-"}</span>
                          )}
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

      <Panel title={`Rashdul Kiblat Bulan · ${y}`}>
        <p className="mb-3 text-sm text-muted">Saat Bulan berkulminasi tepat di atas Ka&apos;bah (dapat diamati bila Bulan di atas ufuk lokasi).</p>
        <MoonRashdul tz={tz} year={y} />
      </Panel>
      <p className="mt-3 text-xs text-muted">
        Arah, jarak, bayangan kiblat, rashdul kiblat Matahari, dan antipoda dihitung dengan QiblaService
        (@persislabs/persis-times), sama dengan menu Arah Kiblat PERSIS Times. Rashdul kiblat Bulan dicari dari kulminasi
        atas Bulan di Makkah (MoonFunction persis-times), karena fungsi bawaan library versi ini menghasilkan kulminasi bawah.
      </p>
    </>
  );
}
