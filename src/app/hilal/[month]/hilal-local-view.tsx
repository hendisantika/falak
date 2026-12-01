"use client";

import {useMemo} from "react";

import {DownloadTextButton, Output, Panel} from "@/components/ui";
import {Globe} from "@/lib/astro/horison";
import {padMiddle} from "@/lib/astro/time";
import {useSettings} from "@/lib/settings";

import {cell, conjunctionInfo, fmtUT, HILAL_COLUMNS, hilalRow} from "./hilal-calc";
import {HilalMonthShell} from "./hilal-month-shell";
import type {HilalMonthContext} from "./hilal-month-shell";

function LocalTable({hilal, monthName}: HilalMonthContext) {
  const {location} = useSettings();

  const output = useMemo(() => {
    const globe = Globe.fromLoc(location);
    const offset = location.offset || 420;
    const {conjunction, meeusConjunction, equatorConjunction} = conjunctionInfo(hilal);
    const zone = offset >= 0 ? "+" + offset / 60 : String(offset / 60);
    const width = 15 * HILAL_COLUMNS.length;

    let result = `Data                : Hilal
Lokasi              : ${location.name ? location.name + " (" + globe + ")" : globe}
Bulan               : ${monthName}
Konjungsi(VSOP&ELP) : ${fmtUT(conjunction)} UT
                    : ${fmtUT(conjunction, offset)} UTC ${zone}
Konjungsi(Meeus)    : ${fmtUT(meeusConjunction)} UT
Konjungsi(Ekuator)  : ${fmtUT(equatorConjunction)} UT
`;
    result += "=".repeat(width) + "\n";
    result += HILAL_COLUMNS.map((c) => padMiddle(c.label, 15)).join("") + "\n";
    result += "=".repeat(width) + "\n";
    for (let d = -1; d <= 1; d++) {
      const row = hilalRow(hilal, globe, d, {alt: "a", elongation: "g"}, offset);
      result += HILAL_COLUMNS.map((c) => cell(row[c.key])).join("") + "\n";
    }
    return result;
  }, [hilal, monthName, location]);

  return (
    <Panel title="Info" tools={<DownloadTextButton content={output} filename="hilal-lokal.txt" />}>
      <Output>{output}</Output>
    </Panel>
  );
}

export function HilalLocalView() {
  return <HilalMonthShell tab="local">{(ctx) => <LocalTable {...ctx} />}</HilalMonthShell>;
}
