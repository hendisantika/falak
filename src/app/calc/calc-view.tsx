"use client";

import eqtime from "astronomia/eqtime";
import {Button} from "@heroui/react";
import {useRouter, useSearchParams} from "next/navigation";
import {useMemo, useState} from "react";

import {DownloadTextButton, Output, PageHeader, Panel, TextInput} from "@/components/ui";
import {deltaTJD, GST, obliquity, R2D} from "@/lib/astro/horison";
import {dateToJD, strToDate} from "@/lib/astro/time";
import moment from "@/lib/moment";
import {withQuery} from "@/lib/query";

function calc(timeStr: string): string {
  const time = timeStr ? strToDate(timeStr) : new Date();
  if (!time) {
    return "Err: Input waktu tidak valid.";
  }
  const jd = dateToJD(time);
  const deltaT = deltaTJD(jd);
  const jde = jd + deltaT / 86400;
  const [ε, Δψ, Δε] = obliquity(jde) as number[];
  const EoT = (eqtime.eSmart(jde) / (2 * Math.PI)) * 86400000;
  const gst = GST(jd) * R2D;

  return `JD               : ${jd.toFixed(6)}
Time (UT)        : ${moment(time).utc().format("YYYY-MM-DD HH:mm:ss")}
DeltaT           : ${deltaT.toFixed(2)}
Obliquity(ε)     : ${(ε * R2D).toFixed(5)}°
Nutasi Lon (Δψ)  : ${(Δψ * R2D * 3600).toFixed(6)}"
Nutasi ε(Δε)     : ${(Δε * R2D * 3600).toFixed(6)}"
EoT              : ${EoT < 0 ? "-" : ""}${moment.utc(Math.abs(EoT)).format("mm:ss.S")}
GST              : ${gst.toFixed(5)}°
`;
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
  const output = useMemo(() => calc(time), [time]);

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
      <Panel title="Hasil" tools={<DownloadTextButton content={output} filename="calc.txt" />}>
        <Output>{output}</Output>
      </Panel>
    </>
  );
}
