"use client";

import {useState} from "react";

import {DownloadButtons, NumberField, PageHeader, Panel, SelectField} from "@/components/ui";
import {
  formatGregorian,
  GREGORIAN_MONTHS,
  gregorianFromJdn,
  HIJRI_SYSTEMS,
  hijriMonthLength,
  hijriOf,
  jdnFromGregorianChecked,
  jdnFromHijri,
  systemLabel,
  weekday,
} from "@/lib/convert";
import type {GregorianDate, HijriSystem} from "@/lib/convert";
import {fileName} from "@/lib/export";
import {HIJRI_EPOCH_JDN, HIJRI_MONTHS, outsideValidatedNote, todayJdn} from "@/lib/hijri";
import type {HijriDate} from "@/lib/hijri";
import {useSettings} from "@/lib/settings";
import {tzMinutes} from "@/lib/tz";

const G_MONTHS = GREGORIAN_MONTHS.map((label, i) => ({id: i + 1, label}));
const H_MONTHS = HIJRI_MONTHS.map((label, i) => ({id: i + 1, label}));

type State = {source: "g" | "h"; g: GregorianDate; h: HijriDate};

function safe<T>(f: () => T): T | null {
  try {
    return f();
  } catch {
    return null;
  }
}

function formatHijri(h: HijriDate) {
  return `${h.day} ${HIJRI_MONTHS[h.month - 1]} ${h.year} H`;
}

export function ConvertView() {
  const {location, criteria} = useSettings();
  const [system, setSystem] = useState<HijriSystem>(criteria);
  const [state, setState] = useState<State>(() => {
    const jdn = todayJdn(tzMinutes(location));
    return {source: "g", g: gregorianFromJdn(jdn), h: hijriOf(criteria, jdn)};
  });

  const jdn = state.source === "g" ? jdnFromGregorianChecked(state.g) : safe(() => jdnFromHijri(system, state.h));
  // Tanggal Hijriah baru ada sejak 1 Muharram 1 H (16 Juli 622 M); sebelum itu tidak dihitung.
  const beforeEpoch = jdn !== null && jdn < HIJRI_EPOCH_JDN;
  // Formulir yang tidak sedang diedit mengikuti hasil konversi.
  const g = state.source === "g" || jdn === null ? state.g : gregorianFromJdn(jdn);
  const h = state.source === "h" || jdn === null || beforeEpoch ? state.h : (safe(() => hijriOf(system, jdn)) ?? state.h);

  const editG = (patch: Partial<GregorianDate>) => setState({source: "g", g: {...g, ...patch}, h});
  const editH = (patch: Partial<HijriDate>) => setState({source: "h", g, h: {...h, ...patch}});

  const compare =
    jdn === null || beforeEpoch
      ? []
      : HIJRI_SYSTEMS.map((s) => ({id: s.id, label: s.label, date: safe(() => hijriOf(s.id, jdn))}));

  const monthLen = state.source === "h" ? safe(() => hijriMonthLength(system, h.year, h.month)) : null;
  const error = beforeEpoch
    ? "Kalender Hijriah dimulai 1 Muharram 1 H (Jumat, 16 Juli 622 M). Isi tahun Masehi 622 atau sesudahnya."
    : jdn !== null
      ? ""
      : state.source === "g"
        ? "Tanggal Masehi tidak valid."
        : monthLen
          ? `${HIJRI_MONTHS[h.month - 1]} ${h.year} H hanya ${monthLen} hari menurut ${systemLabel(system)}.`
          : "Tanggal Hijriah tidak valid.";

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <>
      <PageHeader title="Konversi Tanggal" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Masehi">
          <div className="grid grid-cols-[5rem_1fr_6rem] items-end gap-2">
            <NumberField label="Tanggal" step="1" value={g.day} onChange={(day) => editG({day})} />
            <SelectField label="Bulan" options={G_MONTHS} value={g.month} onChange={(month) => editG({month})} />
            <NumberField label="Tahun" step="1" value={g.year} onChange={(year) => editG({year})} />
          </div>
          <p className="mt-3 text-lg font-semibold text-malam">{jdn !== null ? `${formatGregorian(jdn)} M` : "—"}</p>
          <p className="text-xs text-muted">Kalender Gregorian sejak 15 Oktober 1582, Julian sebelumnya.</p>
        </Panel>
        <Panel title="Hijriah">
          <SelectField className="mb-2" label="Sistem" options={HIJRI_SYSTEMS} value={system} onChange={setSystem} />
          <div className="grid grid-cols-[5rem_1fr_6rem] items-end gap-2">
            <NumberField label="Tanggal" step="1" value={h.day} onChange={(day) => editH({day})} />
            <SelectField label="Bulan" options={H_MONTHS} value={h.month} onChange={(month) => editH({month})} />
            <NumberField label="Tahun" step="1" value={h.year} onChange={(year) => editH({year})} />
          </div>
          <p className="mt-3 text-lg font-semibold text-malam">
            {jdn !== null && !beforeEpoch ? `${weekday(jdn)}, ${formatHijri(h)}` : "—"}
          </p>
          <p className="text-xs text-muted">
            {system === "URFI"
              ? "Urfi tidak berdasarkan visibilitas hilal; beda satu hari bisa terjadi dibanding hisab hakiki."
              : `Hisab hakiki: awal bulan mengikuti kriteria ${systemLabel(system).replace("Hakiki · ", "")}.`}
          </p>
        </Panel>
      </div>

      {error && <p className="mt-4 rounded-xl bg-warning-soft px-4 py-3 text-sm">{error}</p>}
      {!error && system !== "URFI" && outsideValidatedNote(h.year) && (
        <p className="mt-4 rounded-xl bg-warning-soft px-4 py-3 text-sm">{outsideValidatedNote(h.year)}</p>
      )}

      {jdn !== null && !beforeEpoch && (
        <Panel
          className="mt-4"
          title={`Perbandingan · ${formatGregorian(jdn)} M`}
          tools={
            <DownloadButtons
              filename={fileName("konversi-tanggal", `${g.year}-${pad(g.month)}-${pad(g.day)}`)}
              tables={() => [
                {
                  name: "Konversi Tanggal",
                  meta: [
                    ["Masehi", `${formatGregorian(jdn)} M`],
                    ["JDN", jdn],
                  ],
                  header: ["Sistem", "Tanggal", "Bulan", "Tahun", "Tanggal Hijriah"],
                  rows: compare.map((c) => [
                    c.label,
                    c.date?.day ?? null,
                    c.date ? HIJRI_MONTHS[c.date.month - 1] : null,
                    c.date?.year ?? null,
                    c.date ? formatHijri(c.date) : "-",
                  ]),
                },
              ]}
            />
          }
        >
          <dl className="divide-y divide-separator text-sm">
            {compare.map((c) => (
              <div key={c.id} className={"flex flex-wrap justify-between gap-x-4 py-1.5 " + (c.id === system ? "font-semibold" : "")}>
                <dt className={c.id === system ? "" : "text-muted"}>{c.label}</dt>
                <dd className="tabular-nums">{c.date ? formatHijri(c.date) : "-"}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-muted">
            Hakiki memakai CalendarService (Almanak PERSIS Times); Urfi memakai kalender aritmetik JulianDay (epoch 16 Juli
            622 M) — sama dengan Konversi Kalender di PERSIS Times. Pergantian hari Hijriah dihitung mulai tengah malam.
          </p>
        </Panel>
      )}
    </>
  );
}
