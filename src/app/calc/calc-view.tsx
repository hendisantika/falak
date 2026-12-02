"use client";

import {DynamicalTime, NutationAndObliquity, SunFunction} from "@persislabs/persis-times";
import {Button} from "@heroui/react";
import {useRouter, useSearchParams} from "next/navigation";
import {useMemo, useState} from "react";

import {DownloadButtons, Output, PageHeader, Panel, TextInput} from "@/components/ui";
import {dateToJD, strToDate} from "@/lib/astro/time";
import {fileName} from "@/lib/export";
import moment from "@/lib/moment";
import {withQuery} from "@/lib/query";

const dynTime = new DynamicalTime();
const nutation = new NutationAndObliquity();
const sun = new SunFunction();

type CalcResult = {error: string; rows: [string, string | number][]};

function calc(timeStr: string): CalcResult {
  const time = timeStr ? strToDate(timeStr) : new Date();
  if (!time) {
    return {error: "Input waktu tidak valid.", rows: []};
  }
  const jd = dateToJD(time);
  const deltaT = dynTime.deltaT(jd);
  const ε = nutation.trueObliquityOfEcliptic(jd, deltaT);
  const Δψ = nutation.nutationInLongitude(jd, deltaT);
  const Δε = nutation.nutationInObliquity(jd, deltaT);
  const EoT = sun.equationOfTime(jd, deltaT) * 3600000;
  const gst = sun.greenwichApparentSiderialTime(jd, deltaT);

  return {
    error: "",
    rows: [
      ["JD", jd.toFixed(6)],
      ["Time (UT)", moment(time).utc().format("YYYY-MM-DD HH:mm:ss")],
      ["DeltaT (detik)", deltaT.toFixed(2)],
      ["Obliquity(ε)", `${ε.toFixed(5)}°`],
      ["Nutasi Lon (Δψ)", `${(Δψ * 3600).toFixed(6)}"`],
      ["Nutasi ε(Δε)", `${(Δε * 3600).toFixed(6)}"`],
      ["EoT", `${EoT < 0 ? "-" : ""}${moment.utc(Math.abs(EoT)).format("mm:ss.S")}`],
      ["GST", `${gst.toFixed(5)}°`],
    ],
  };
}

export function CalcView() {
  const params = useSearchParams();
  const router = useRouter();
  const time = params.get("time") || "";

  const [draft, setDraft] = useState(time);
  const [synced, setSynced] = useState(time);
  if (synced !== time) {
    setSynced(time);
    setDraft(time);
  }

  // Tanpa input → waktu sekarang (dihitung saat render, seperti versi aslinya).
  const result = useMemo(() => calc(time), [time]);
  const output = result.error
    ? `Err: ${result.error}`
    : result.rows.map(([k, v]) => `${k.padEnd(17)}: ${v}`).join("\n") + "\n";
  const tables = [{name: "Kalkulator", header: ["Besaran", "Nilai"], rows: result.rows}];

  return (
    <>
      <PageHeader title="Kalkulator" />
      <Panel
        className="mb-4"
        footer={
          <Button size="sm" onPress={() => router.push(withQuery("/calc", {time: draft}))}>
            Generate
          </Button>
        }
        title="Parameter"
      >
        <TextInput
          className="max-w-sm"
          label="Waktu (UT)"
          placeholder="YYYY-MM-DD HH:mm:ss (kosong = sekarang)"
          value={draft}
          onChange={setDraft}
        />
      </Panel>
      <Panel title="Hasil" tools={<DownloadButtons filename={fileName("kalkulator", String(result.rows[1]?.[1] ?? "").replace(/:/g, ""))} isDisabled={!!result.error} tables={tables} text={output} />}>
        <Output>{output}</Output>
      </Panel>
    </>
  );
}
