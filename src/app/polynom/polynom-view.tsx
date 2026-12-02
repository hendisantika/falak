"use client";

import {Button} from "@heroui/react";
import {useRouter, useSearchParams} from "next/navigation";
import {useMemo, useState} from "react";

import {DownloadButtons, Output, PageHeader, Panel, SelectField, TextInput} from "@/components/ui";
import type {Option} from "@/components/ui";
import {fileName} from "@/lib/export";
import type {ExportTable} from "@/lib/export";
import {padMiddle, strToDate, dateToJD, toScientific} from "@/lib/astro/time";
import moment from "@/lib/moment";
import {polynomial} from "@/lib/polynom";
import type {PolyKey} from "@/lib/polynom";
import {queryNumber, withQuery} from "@/lib/query";

type BodyKey = "sun" | "moon";
type UnitKey = "deg" | "rad";

const NAMES: Record<BodyKey, string> = {sun: "matahari", moon: "bulan"};
const UNITS: Record<UnitKey, string> = {deg: "Derajat", rad: "Radian"};

const PARTS: [PolyKey, string, "lon" | "lat" | "range" | "ra" | "dec" | "gha"][] = [
  ["L", "Lon (unit)", "lon"],
  ["B", "Lat (unit)", "lat"],
  ["R", "Range (KM)", "range"],
  ["Ra", "Ra (unit)", "ra"],
  ["Dec", "Dec (unit)", "dec"],
  ["GHA", "GHA (unit)", "gha"],
];

const BODY_OPTIONS: Option<BodyKey>[] = [
  {id: "sun", label: "Matahari"},
  {id: "moon", label: "Bulan"},
];
const UNIT_OPTIONS: Option<UnitKey>[] = [
  {id: "deg", label: "Derajat"},
  {id: "rad", label: "Radian"},
];
const ORDE_OPTIONS: Option<number>[] = Array.from({length: 8}, (_, i) => ({id: i + 2, label: String(i + 2)}));

type Model = {body: BodyKey; unit: UnitKey; orde: number; T0: string; from: string; to: string};

function calcPolynom(model: Model): {output: string; valid: boolean; tables?: ExportTable[]} {
  const T0 = strToDate(model.T0);
  const begin = strToDate(model.from);
  const end = strToDate(model.to);
  if (!T0 || !begin || !end) {
    return {output: "Err: Input waktu tidak valid.", valid: false};
  }
  const jT0 = dateToJD(T0);
  const jBegin = dateToJD(begin);
  const jEnd = dateToJD(end);
  if (jBegin >= jEnd) {
    return {output: 'Err: Waktu "sampai" harus lebih besar dari waktu "dari".', valid: false};
  }
  const range = jEnd - jBegin;
  if (model.body === "sun" && range > 366) {
    return {output: "Err: Range tanggal tidak boleh > 366 hari.", valid: false};
  } else if (model.body === "moon" && range > 30) {
    return {output: "Err: Range tanggal tidak boleh > 30 hari.", valid: false};
  }

  const orde = model.orde;
  const orders = [...Array(orde + 1).keys()];
  const suku = orders
    .slice(2)
    .map((v) => `a${v}*t^${v}`)
    .join(" + ");
  const {poly: POLYNOM, err: errors} = polynomial(model.body, jT0, jBegin - jT0, jEnd - jT0, orde);
  const fmt = (d: Date) => moment(d).utc().format("YYYY-MM-DD HH:mm:ss");

  let str = `Data           : Polinomial posisi ${NAMES[model.body]}
T0             : JD ${jT0.toFixed(6).padStart(15, " ")} = ${fmt(T0)} UT
Valid dari     : JD ${jBegin.toFixed(6).padStart(15, " ")} = ${fmt(begin)} UT
Valid sampai   : JD ${jEnd.toFixed(6).padStart(15, " ")} = ${fmt(end)} UT

    *  t = JD - T0
    *  Posisi(JD) = X(t) = a0 + a1*t${suku ? " + " + suku : ""}

***************************************${"*".repeat(orde * 20)}
     X(t) \\ a      ${orders.map((v) => padMiddle(String(v), 20)).join("")}
***************************************${"*".repeat(orde * 20)}
`;
  const satuan = UNITS[model.unit];
  const faktor = model.unit === "deg" ? 1 : Math.PI / 180;
  PARTS.forEach(([key, label]) => {
    str +=
      label.replace("(unit)", `(${satuan})`).padEnd(15, " ") +
      POLYNOM[key].map((v) => toScientific(key !== "R" ? v * faktor : v, 10, 6).padStart(20, " ")).join("") +
      "\n";
  });
  str += "*".repeat(orde * 20 + 39);
  str += "\nError:";
  PARTS.forEach(([, label, key]) => {
    let v = errors[key];
    if (key !== "range") {
      v *= 3600;
    }
    str += "\n" + label.replace("(unit)", '(")').padEnd(15, " ") + v.toFixed(8).padStart(20, " ");
  });
  str += "\n\nSampel posisi: ephemeris geosentris @persislabs/persis-times (sama dengan PERSIS Times).";

  const tables: ExportTable[] = [
    {
      name: `Polinomial ${NAMES[model.body]}`,
      meta: [
        ["T0", `JD ${jT0.toFixed(6)} = ${fmt(T0)} UT`],
        ["Valid dari", `JD ${jBegin.toFixed(6)} = ${fmt(begin)} UT`],
        ["Valid sampai", `JD ${jEnd.toFixed(6)} = ${fmt(end)} UT`],
        ["Rumus", `t = JD - T0; X(t) = a0 + a1*t${suku ? " + " + suku : ""}`],
        ["Satuan sudut", satuan],
      ],
      header: ["X(t)", ...orders.map((v) => `a${v}`)],
      rows: PARTS.map(([key, label]) => [
        label.replace("(unit)", `(${satuan})`),
        ...POLYNOM[key].map((v) => (key !== "R" ? v * faktor : v)),
      ]),
    },
    {
      name: "Error",
      header: ["Komponen", "Error maksimum"],
      rows: PARTS.map(([, label, key]) => [
        label.replace("(unit)", '(")'),
        key !== "range" ? errors[key] * 3600 : errors[key],
      ]),
    },
  ];
  return {output: str, valid: true, tables};
}

export function PolynomView() {
  const params = useSearchParams();
  const router = useRouter();

  const today = moment().format("YYYY-MM-DD");
  const body = (params.get("body") === "moon" ? "moon" : "sun") as BodyKey;
  const query: Model = {
    body,
    unit: params.get("unit") === "rad" ? "rad" : "deg",
    orde: Math.min(9, Math.max(2, Math.floor(queryNumber(params, "orde") ?? 2))),
    T0: params.get("T0") || `${today} 00:00:00`,
    from: params.get("from") || `${today} 00:00:00`,
    to: params.get("to") || `${today} 23:59:59`,
  };

  const [draft, setDraft] = useState(query);
  const queryKey = params.toString();
  const [syncedKey, setSyncedKey] = useState(queryKey);
  if (syncedKey !== queryKey) {
    setSyncedKey(queryKey);
    setDraft(query);
  }

  const {output, valid, tables} = useMemo(
    () => calcPolynom(query),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [queryKey],
  );

  return (
    <>
      <PageHeader title="Generate Polinomial" />
      <Panel
        className="mb-4"
        footer={
          <Button size="sm" onPress={() => router.push(withQuery("/polynom", {...draft}))}>
            Generate
          </Button>
        }
        title="Parameter"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField label="Objek" options={BODY_OPTIONS} value={draft.body} onChange={(v) => setDraft({...draft, body: v})} />
          <TextInput label="T0 (UT)" placeholder="YYYY-MM-DD HH:mm:ss" value={draft.T0} onChange={(v) => setDraft({...draft, T0: v})} />
          <SelectField label="Satuan" options={UNIT_OPTIONS} value={draft.unit} onChange={(v) => setDraft({...draft, unit: v})} />
          <TextInput label="Dari (UT)" placeholder="YYYY-MM-DD HH:mm:ss" value={draft.from} onChange={(v) => setDraft({...draft, from: v})} />
          <SelectField label="Orde Polinomial" options={ORDE_OPTIONS} value={draft.orde} onChange={(v) => setDraft({...draft, orde: v})} />
          <TextInput label="Sampai (UT)" placeholder="YYYY-MM-DD HH:mm:ss" value={draft.to} onChange={(v) => setDraft({...draft, to: v})} />
        </div>
      </Panel>
      <Panel
        title="Hasil"
        tools={
          <DownloadButtons
            filename={fileName("polinomial", NAMES[query.body], query.T0.slice(0, 10))}
            isDisabled={!valid}
            tables={tables ?? []}
            text={valid ? output : ""}
          />
        }
      >
        <Output>{output}</Output>
      </Panel>
    </>
  );
}
