"use client";

import {useMemo, useState} from "react";

import {
  ALT_METHOD_OPTIONS,
  DownloadTextButton,
  ELONGATION_METHOD_OPTIONS,
  Output,
  Panel,
  SelectField,
} from "@/components/ui";
import {INDONESIA_LOCATIONS} from "@/lib/astro/data";
import {Globe} from "@/lib/astro/horison";
import {padMiddle} from "@/lib/astro/time";
import type {AltMethod, ElongationMethod} from "@/lib/settings";

import {cell, conjunctionInfo, fmtUT, HILAL_COLUMNS, hilalRow} from "../hilal-calc";
import {DaySwitch, HilalMonthShell} from "../hilal-month-shell";
import type {HilalMonthContext} from "../hilal-month-shell";

const LOC_COLUMNS = ["Lokasi", "Lintang", "Bujur", "Timezone"];

function IndonesiaTable({hilal, monthName}: HilalMonthContext) {
  const [alt, setAlt] = useState<AltMethod>("a");
  const [elongation, setElongation] = useState<ElongationMethod>("g");
  const [day, setDay] = useState(0);

  const output = useMemo(() => {
    const method = {alt, elongation};
    const {conjunction, meeusConjunction, equatorConjunction} = conjunctionInfo(hilal);
    const lb = LOC_COLUMNS.map((l, i) => padMiddle(l, i === 0 ? 45 : 15)).join("") +
      HILAL_COLUMNS.map((c) => padMiddle(c.label, 15)).join("");
    const garis = "*".repeat(lb.length);

    const header = `Data                : Hilal Wilayah Indonesia
Bulan               : ${monthName}
Konjungsi(VSOP&ELP) : ${fmtUT(conjunction)} UT
                    : ${fmtUT(conjunction, 60 * 7)} WIB
                    : ${fmtUT(conjunction, 60 * 8)} WITA
                    : ${fmtUT(conjunction, 60 * 9)} WIT
Konjungsi(Meeus)    : ${fmtUT(meeusConjunction)} UT
Konjungsi(Ekuator)  : ${fmtUT(equatorConjunction)} UT
${garis}
${lb}
${garis}
`;
    const body = INDONESIA_LOCATIONS.map((loc) => {
      const offset = parseFloat(loc.zone) * 60;
      const row = hilalRow(hilal, Globe.fromLoc(loc), day, method, offset);
      return (
        loc.name.padEnd(45, " ") +
        cell(loc.lat) +
        cell(loc.lon) +
        cell("GMT" + loc.zone) +
        HILAL_COLUMNS.map((c) => cell(row[c.key])).join("")
      );
    }).join("\n");
    return header + body;
  }, [hilal, monthName, alt, elongation, day]);

  return (
    <div className="grid gap-4">
      <Panel title="Metode">
        <div className="grid max-w-xl gap-3 sm:grid-cols-2">
          <SelectField label="Altitude" options={ALT_METHOD_OPTIONS} value={alt} onChange={setAlt} />
          <SelectField label="Elongasi" options={ELONGATION_METHOD_OPTIONS} value={elongation} onChange={setElongation} />
        </div>
      </Panel>
      <Panel
        title={<DaySwitch value={day} onChange={setDay} />}
        tools={<DownloadTextButton content={output} filename="hilal-wilayah-indonesia.txt" />}
      >
        <Output>{output}</Output>
      </Panel>
    </div>
  );
}

export function HilalIdView() {
  return <HilalMonthShell tab="id">{(ctx) => <IndonesiaTable {...ctx} />}</HilalMonthShell>;
}
