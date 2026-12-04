"use client";

import {ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight} from "@gravity-ui/icons";
import {Table} from "@heroui/react";
import {useSearchParams} from "next/navigation";
import {useMemo, useState} from "react";

import {CriteriaSelect} from "@/components/criteria-select";
import {DownloadButtons, NavLinks, PageHeader, Panel} from "@/components/ui";
import {fileName, placeSlug} from "@/lib/export";
import type {ExportTable} from "@/lib/export";
import {Globe} from "@/lib/astro/horison";
import {padMiddle} from "@/lib/astro/time";
import {criteriaLabel, HIJRI_MONTHS, hijriFromJdn, jdnFromGregorian, jdnToUtcMs, monthInfo} from "@/lib/hijri";
import moment from "@/lib/moment";
import {prayerSchedule} from "@/lib/prayer";
import type {PrayerTimeRow} from "@/lib/prayer";
import {DUHA_OPTIONS, HIGH_LATITUDE_OPTIONS, methodName, PRAYER_HINTS, PRAYER_KEYS, PRAYER_LABELS} from "@/lib/prayer-options";
import {queryNumber, withQuery} from "@/lib/query";
import {useSettings} from "@/lib/settings";
import {tzMinutes} from "@/lib/tz";

type Ymd = {year: number; month: number; day: number};

type DayRow = {
  /** JDN tanggal sipil. */
  jdn: number;
  /** Kolom pertama: tanggal di kalender yang dipilih (2 digit). */
  day: string;
  /** Tanggal padanan di kalender lain (mode Hijriah: Masehi; mode Masehi: Hijriah menurut kriteria). */
  other: string;
  times: ReturnType<typeof prayerSchedule>;
};

function gregorianFromJdn(jdn: number): Ymd {
  const d = new Date(jdnToUtcMs(jdn));
  return {year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate()};
}

export function ShalatView() {
  const params = useSearchParams();
  const {location, prayer, criteria} = useSettings();

  // "Hari ini" menurut zona waktu lokasi.
  const [nowMs] = useState(() => Date.now());
  const local = new Date(nowMs + tzMinutes(location) * 60_000);
  const today = {y: local.getUTCFullYear(), m: local.getUTCMonth() + 1, d: local.getUTCDate()};
  const todayJdn = jdnFromGregorian(today.y, today.m, today.d);

  const hijriMode = params.get("cal") === "h";
  const base = hijriMode ? hijriFromJdn(criteria, todayJdn) : {year: today.y, month: today.m};
  const y = Math.max(1, Math.floor(queryNumber(params, "y") ?? base.year));
  const m = Math.min(12, Math.max(1, Math.floor(queryNumber(params, "m") ?? base.month)));

  const monthLabel = hijriMode ? `${HIJRI_MONTHS[m - 1]} ${y} H` : moment(new Date(y, m - 1, 1)).format("MMMM YYYY");

  const {rows, text, table} = useMemo(() => {
    let rows: DayRow[];
    if (hijriMode) {
      const info = monthInfo(criteria, y, m);
      rows = Array.from({length: info.count}, (_, i) => {
        const jdn = info.start + i;
        return {
          jdn,
          day: String(i + 1).padStart(2, "0"),
          other: moment(jdnToUtcMs(jdn)).utc().format("ddd, D MMM YYYY"),
          times: prayerSchedule(gregorianFromJdn(jdn), location, prayer),
        };
      });
    } else {
      const last = new Date(y, m, 0).getDate();
      rows = Array.from({length: last}, (_, i) => {
        const jdn = jdnFromGregorian(y, m, i + 1);
        const h = hijriFromJdn(criteria, jdn);
        return {
          jdn,
          day: String(i + 1).padStart(2, "0"),
          other: `${h.day} ${HIJRI_MONTHS[h.month - 1]} ${h.year}`,
          times: prayerSchedule({year: y, month: m, day: i + 1}, location, prayer),
        };
      });
    }

    const globe = Globe.fromLoc(location);
    const lokasi = location.name ? `${location.name} (${globe})` : String(globe);
    const highLat = prayer.highLatitude && prayer.highLatitude !== "none" ? HIGH_LATITUDE_OPTIONS.find((o) => o.id === prayer.highLatitude) : null;
    const metode = methodName(prayer) + (highLat ? `; lintang tinggi: ${highLat.label}` : "");
    const hhmm = (t: PrayerTimeRow) => (t.substitute ? `${t.hhmm}*` : t.hhmm);
    const otherWidth = 24;
    const otherLabel = hijriMode ? "Masehi" : "Hijriah";

    const head = [
      " Tanggal ",
      padMiddle(otherLabel, otherWidth),
      ...PRAYER_KEYS.map((k) => padMiddle(PRAYER_LABELS[k], 12)),
    ].join(" ");
    const garis = "*".repeat(head.length);
    const text = [
      `Data         : Waktu Shalat`,
      `Lokasi       : ${lokasi}`,
      `Bulan        : ${monthLabel}`,
      `Kriteria     : ${criteriaLabel(criteria)}${hijriMode ? " (bulan Hijriah)" : ""}`,
      `Metode       : ${metode}`,
      garis,
      head,
      garis,
      ...rows.map((r) =>
        [
          `${r.day}  `.padStart(9, " "),
          padMiddle(r.other, otherWidth),
          ...r.times.map((t) => padMiddle(hhmm(t), 12)),
        ].join(" "),
      ),
      ...(rows.some((r) => r.times.some((t) => t.substitute)) ? ["", "* waktu pengganti lintang tinggi"] : []),
    ].join("\n");

    const table: ExportTable = {
      name: "Jadwal Waktu Salat",
      meta: [
        ["Bulan", monthLabel],
        ["Kriteria", criteriaLabel(criteria)],
        ["Lokasi", lokasi],
        ["Metode", metode],
      ],
      header: ["Tanggal", otherLabel, ...PRAYER_KEYS.map((k) => PRAYER_LABELS[k])],
      rows: rows.map((r) => [r.day, r.other, ...r.times.map(hhmm)]),
    };

    return {rows, text, table};
  }, [hijriMode, criteria, y, m, monthLabel, location, prayer]);

  const href = (yy: number, mm: number) => withQuery("/shalat", {cal: hijriMode ? "h" : undefined, y: yy, m: mm});

  // Pindah kalender dengan tetap menampilkan bulan yang bersesuaian (patokan: pertengahan bulan).
  const midJdn = rows[Math.floor(rows.length / 2)]?.jdn ?? todayJdn;
  const midHijri = hijriFromJdn(criteria, midJdn);
  const midGreg = gregorianFromJdn(midJdn);
  const switchLinks = [
    {href: withQuery("/shalat", {y: midGreg.year, m: midGreg.month}), label: "Masehi", active: !hijriMode},
    {href: withQuery("/shalat", {cal: "h", y: midHijri.year, m: midHijri.month}), label: "Hijriah", active: hijriMode},
  ];

  return (
    <>
      <PageHeader title="Waktu Shalat">
        <CriteriaSelect />
        <div aria-label="Kalender" className="flex items-center gap-2 text-sm" role="group">
          <span className="text-muted">Kalender</span>
          <NavLinks links={switchLinks} />
        </div>
      </PageHeader>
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
          <DownloadButtons
            filename={fileName("waktu-shalat", `${y}-${String(m).padStart(2, "0")}${hijriMode ? "H" : ""}`, placeSlug(location))}
            tables={[table]}
            text={text}
          />
        }
      >
        <p className="mb-3 text-sm text-muted">
          Lokasi {location.name || "koordinat kustom"}, metode {methodName(prayer)}
          {prayer.highLatitude && prayer.highLatitude !== "none"
            ? `, lintang tinggi: ${HIGH_LATITUDE_OPTIONS.find((o) => o.id === prayer.highLatitude)?.label}`
            : ""}
          .
          {" "}
          Tanggal Hijriah menurut kriteria {criteriaLabel(criteria)}
          {hijriMode ? "; tanggal Hijriah berganti saat Magrib, baris menunjukkan hari Masehi tempat tanggal itu jatuh." : "."}
        </p>
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label={`Jadwal waktu shalat ${monthLabel}`} className="min-w-[920px]">
              <Table.Header>
                <Table.Column isRowHeader>Tanggal</Table.Column>
                <Table.Column>{hijriMode ? "Masehi" : "Hijriah"}</Table.Column>
                {PRAYER_KEYS.map((k) => (
                  <Table.Column key={k} className="text-center">
                    {PRAYER_HINTS[k] ? (
                      <span
                        className="cursor-help underline decoration-dotted underline-offset-4"
                        title={k === "duha" ? DUHA_OPTIONS.find((o) => o.id === (prayer.duha ?? "syuruk15"))?.description : PRAYER_HINTS[k]}
                      >
                        {PRAYER_LABELS[k]}
                      </span>
                    ) : (
                      PRAYER_LABELS[k]
                    )}
                  </Table.Column>
                ))}
              </Table.Header>
              <Table.Body>
                {rows.map((r) => {
                  const isToday = r.jdn === todayJdn;
                  return (
                    <Table.Row key={r.jdn} className={isToday ? "bg-kuningan/15 font-semibold" : undefined}>
                      <Table.Cell>{r.day}</Table.Cell>
                      <Table.Cell className="whitespace-nowrap text-muted">{r.other}</Table.Cell>
                      {r.times.map((t) => (
                        <Table.Cell key={t.key} className="text-center tabular-nums">
                          {t.note ? (
                            <span className={"cursor-help " + (t.substitute ? "italic text-zamrud" : "text-muted underline decoration-dotted")} title={t.note}>
                              {t.substitute ? `${t.hhmm}*` : t.hhmm}
                            </span>
                          ) : (
                            t.hhmm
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
        <p className="mt-3 text-xs text-muted">
          Akhir Isya = pertengahan malam antara Magrib dan Subuh (Nisful Lail).{" "}
          {prayer.elevationCorrection
            ? `Syuruq & Magrib memakai koreksi ketinggian tempat ${location.height || 0} m.`
            : "Koreksi ketinggian tempat untuk Syuruq & Magrib tidak dipakai (seperti PERSIS Times); di dataran tinggi, mis. 700 m, Syuruq ±3 menit lebih awal dan Magrib ±3 menit lebih lambat. Bisa diaktifkan di Pengaturan → Waktu Shalat."}
        </p>
        {rows.some((r) => r.times.some((t) => t.substitute)) && (
          <p className="mt-3 text-xs text-muted">
            <span className="italic text-zamrud">Angka bertanda *</span> adalah waktu pengganti lintang tinggi:{" "}
            {HIGH_LATITUDE_OPTIONS.find((o) => o.id === prayer.highLatitude)?.description}
          </p>
        )}
        {rows.some((r) => r.times.some((t) => t.hours === null)) && (
          <p className="mt-3 text-xs text-muted">
            Sel &quot;-&quot; berarti waktu itu tidak terjadi secara astronomis pada lintang ini (arahkan kursor untuk sebabnya). Metode
            pengganti bisa dipilih di Pengaturan → Waktu Shalat → Lintang tinggi.
          </p>
        )}
      </Panel>
    </>
  );
}
