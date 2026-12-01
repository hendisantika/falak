"use client";

import {Fragment} from "react";

import {Panel} from "@/components/ui";

import {EclipseShell} from "./eclipse-shell";
import type {EclipseContext} from "./eclipse-shell";

const {PI, abs} = Math;
const R2D = 180 / PI;

function coef(v: number) {
  return abs(v) > 5e-8 ? v.toFixed(7) : "";
}

function Section({title}: {title: string}) {
  return (
    <tr>
      <th className="pt-4 pb-1 text-left font-semibold" colSpan={5}>
        {title}
      </th>
    </tr>
  );
}

function SeriesRow({name, values}: {name: string; values: string[]}) {
  return (
    <tr className="border-t border-separator">
      <th className="py-1 pr-3 text-center font-medium">{name}</th>
      {[0, 1, 2, 3].map((i) => (
        <td key={i} className="py-1 pl-3 text-right tabular-nums">
          {values[i] ?? ""}
        </td>
      ))}
    </tr>
  );
}

function InfoTable({info}: EclipseContext) {
  const series = (["x", "y", "μ", "d", "l1", "l2"] as const).map((name) => {
    let s = info[name].slice(0, 4);
    if (name === "μ" || name === "d") {
      s = s.map((v) => v * R2D);
    }
    return {name, values: s.map(coef)};
  });

  const sunMoon = (["sun", "moon"] as const).map((obj) => ({
    obj,
    rows: (["ra", "dec", "range"] as const).map((name) => {
      let s = info[obj][name].slice(0, 4);
      if (name === "ra" || name === "dec") {
        s = s.map((v) => v * R2D);
      }
      return {name, values: s.map((v, i) => (name === "range" && i === 0 ? v.toFixed(3) : coef(v)))};
    }),
  }));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Polinomial Gerhana">
        <div className="overflow-x-auto">
          <table className="w-full font-mono text-xs">
            <tbody>
              <tr>
                <th className="py-1 pr-3 text-left">DeltaT</th>
                <td className="text-right tabular-nums" colSpan={4}>
                  {info.deltaT.toFixed(2)} s
                </td>
              </tr>
              <tr>
                <th className="py-1 pr-3 text-left">T0</th>
                <td className="text-right tabular-nums" colSpan={4}>
                  {String(info.T0).padStart(2, "0")}:00 TDT
                </td>
              </tr>
              <tr className="text-muted">
                <th />
                {[0, 1, 2, 3].map((i) => (
                  <th key={i} className="pt-3 text-right font-medium">
                    {i}
                  </th>
                ))}
              </tr>
              <Section title="Elemen Besselian" />
              {series.map((s) => (
                <SeriesRow key={s.name} name={s.name} values={s.values} />
              ))}
              <SeriesRow name="tanF" values={["", info.tanF1.toFixed(8), info.tanF2.toFixed(8), ""]} />
              {sunMoon.map((o) => (
                <Fragment key={o.obj}>
                  <Section title={o.obj === "sun" ? "Posisi Matahari" : "Posisi Bulan"} />
                  {o.rows.map((r) => (
                    <SeriesRow key={r.name} name={r.name} values={r.values} />
                  ))}
                </Fragment>
              ))}
              <Section title="Lain-lain" />
              <SeriesRow name="GST" values={[(info.GST0 * R2D).toFixed(8), "15.04106864"]} />
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">
          Koefisien polinomial terhadap t (jam) dari T0. μ, d, RA, Dec dalam derajat; jarak dalam KM.
        </p>
      </Panel>
    </div>
  );
}

export function EclipseInfoView() {
  return <EclipseShell tab="info">{(ctx) => <InfoTable {...ctx} />}</EclipseShell>;
}
