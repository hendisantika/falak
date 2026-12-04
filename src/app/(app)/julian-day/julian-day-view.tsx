"use client";

import {useState} from "react";

import {Rows} from "@/app/(app)/solar-eclipse/[date]/eclipse-info-view";
import {DownloadButtons, NumberField, PageHeader, Panel, SelectField, TextInput} from "@/components/ui";
import {calendarFromJd, formatGregorian, GREGORIAN_MONTHS, gregorianFromJdn, jdnFromGregorianChecked, julianDayOf} from "@/lib/convert";
import type {GregorianDate, JdCalendar} from "@/lib/convert";
import {fileName, slug} from "@/lib/export";
import {todayJdn} from "@/lib/hijri";
import {useSettings} from "@/lib/settings";
import {tzHours} from "@/lib/tz";

const G_MONTHS = GREGORIAN_MONTHS.map((label, i) => ({id: i + 1, label}));

function zoneLabel(hours: number) {
  const names: Record<number, string> = {0: "UT", 7: "WIB", 8: "WITA", 9: "WIT"};
  return names[hours] ?? `UTC${hours >= 0 ? "+" : "−"}${Math.abs(hours)}`;
}

function calText(c: JdCalendar) {
  const year = c.year > 0 ? `${c.year}` : `${1 - c.year} SM`;
  return `${c.weekday}, ${c.day} ${GREGORIAN_MONTHS[c.month - 1]} ${year} jam ${c.time}`;
}

function calRows(c: JdCalendar): [string, string][] {
  return [
    ["Hari", c.weekday],
    ["Tanggal", String(c.day)],
    ["Bulan", GREGORIAN_MONTHS[c.month - 1]],
    ["Tahun", c.year > 0 ? String(c.year) : `${1 - c.year} SM`],
    ["Jam", c.time],
  ];
}

export function JulianDayView() {
  const {location} = useSettings();
  const localTz = tzHours(location);
  const zones = [...new Set([0, localTz, 7, 8, 9])].map((z) => ({id: z, label: zoneLabel(z)}));

  // Masehi → JD
  const [date, setDate] = useState<GregorianDate>(() => gregorianFromJdn(todayJdn(0)));
  const [hms, setHms] = useState({h: 0, m: 0, s: 0});
  const [tz, setTz] = useState(0);
  const jdn = jdnFromGregorianChecked(date);
  const timeOk = [hms.h, hms.m, hms.s].every((v) => Number.isFinite(v) && v >= 0) && hms.h < 24 && hms.m < 60 && hms.s < 60;
  const jd = jdn !== null && timeOk ? julianDayOf(date, hms.h, hms.m, hms.s, tz) : null;

  // JD → Masehi
  const [jdText, setJdText] = useState("2451545.0");
  const jdIn = jdText.trim() === "" ? NaN : Number(jdText.replace(",", "."));
  const jdOk = Number.isFinite(jdIn) && jdIn >= 0;
  const ut = jdOk ? calendarFromJd(jdIn) : null;
  const local = jdOk && localTz !== 0 ? calendarFromJd(jdIn, localTz) : null;

  const pad = (n: number) => String(n).padStart(2, "0");
  const toRows: [string, string][] =
    jd === null
      ? []
      : [
          ["Julian Day (JD)", jd.toFixed(6)],
          ["Modified JD (MJD)", (jd - 2400000.5).toFixed(6)],
          ["JD pukul 0h UT", (Math.floor(jd - 0.5) + 0.5).toFixed(1)],
          ["Hari (UT)", calendarFromJd(jd).weekday],
          ["Waktu UT", calText(calendarFromJd(jd))],
        ];

  return (
    <>
      <PageHeader title="Julian Day" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Masehi ke Julian Day"
          tools={
            <DownloadButtons
              filename={fileName("julian-day", `${date.year}-${pad(date.month)}-${pad(date.day)}`, `${pad(hms.h)}${pad(hms.m)}${pad(hms.s)}`, slug(zoneLabel(tz)))}
              isDisabled={jd === null}
              tables={() => [
                {
                  name: "Masehi ke Julian Day",
                  meta: [
                    ["Tanggal", jdn !== null ? `${formatGregorian(jdn)} M` : "-"],
                    ["Jam", `${pad(hms.h)}:${pad(hms.m)}:${pad(hms.s)} ${zoneLabel(tz)}`],
                  ],
                  header: ["Besaran", "Nilai"],
                  rows: toRows,
                },
              ]}
            />
          }
        >
          <div className="grid grid-cols-[5rem_1fr_6rem] items-end gap-2">
            <NumberField label="Tanggal" step="1" value={date.day} onChange={(day) => setDate({...date, day})} />
            <SelectField label="Bulan" options={G_MONTHS} value={date.month} onChange={(month) => setDate({...date, month})} />
            <NumberField label="Tahun" step="1" value={date.year} onChange={(year) => setDate({...date, year})} />
          </div>
          <div className="mt-2 grid grid-cols-4 items-end gap-2">
            <NumberField label="Jam" step="1" value={hms.h} onChange={(h) => setHms({...hms, h})} />
            <NumberField label="Menit" step="1" value={hms.m} onChange={(m) => setHms({...hms, m})} />
            <NumberField label="Detik" value={hms.s} onChange={(s) => setHms({...hms, s})} />
            <SelectField label="Zona" options={zones} value={tz} onChange={setTz} />
          </div>
          <div className="mt-4 rounded-xl bg-default/40 px-4 py-3">
            <div className="text-xs text-muted">Hasilnya:</div>
            <div className="font-mono text-xl font-semibold tabular-nums text-malam">{jd !== null ? jd.toFixed(6) : "—"}</div>
          </div>
          {jd === null ? (
            <p className="mt-3 text-sm text-warning">{jdn === null ? "Tanggal Masehi tidak valid." : "Jam tidak valid."}</p>
          ) : (
            <div className="mt-3">
              <Rows rows={toRows.slice(1)} />
            </div>
          )}
        </Panel>

        <Panel
          title="Julian Day ke Masehi"
          tools={
            <DownloadButtons
              filename={fileName("julian-day", jdOk ? jdIn.toFixed(6).replace(".", "_") : "invalid")}
              isDisabled={!ut}
              tables={() => [
                {
                  name: "Julian Day ke Masehi",
                  meta: [["Julian Day", jdOk ? jdIn : null]],
                  header: ["Zona", "Hari", "Tanggal", "Bulan", "Tahun", "Jam"],
                  rows: [ut && ["UT", ut], local && [zoneLabel(localTz), local]]
                    .filter((x): x is [string, JdCalendar] => !!x)
                    .map(([z, c]) => [z, c.weekday, c.day, GREGORIAN_MONTHS[c.month - 1], c.year, c.time]),
                },
              ]}
            />
          }
        >
          <TextInput label="Nilai Julian Day" value={jdText} onChange={setJdText} />
          <div className="mt-4 rounded-xl bg-default/40 px-4 py-3">
            <div className="text-xs text-muted">Hasilnya (UT):</div>
            <div className="text-lg font-semibold text-malam">{ut ? calText(ut) : "—"}</div>
          </div>
          {ut ? (
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1 text-xs font-medium text-muted">UT</div>
                <Rows rows={calRows(ut)} />
              </div>
              {local && (
                <div>
                  <div className="mb-1 text-xs font-medium text-muted">{zoneLabel(localTz)}</div>
                  <Rows rows={calRows(local)} />
                </div>
              )}
            </div>
          ) : (
            <p className="mt-3 text-sm text-warning">Masukkan nilai Julian Day yang valid (≥ 0).</p>
          )}
        </Panel>
      </div>
      <p className="mt-3 text-xs text-muted">
        Dihitung dengan JulianDay (@persislabs/persis-times) seperti menu Julian Day di PERSIS Times. JD dihitung dari waktu UT
        (zona dikurangkan); kalender Gregorian sejak 15 Oktober 1582, Julian sebelumnya. Jam dibulatkan ke detik terdekat.
      </p>
    </>
  );
}
