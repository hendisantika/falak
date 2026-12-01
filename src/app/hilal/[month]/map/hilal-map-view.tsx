"use client";

import {ArrowDownToLine} from "@gravity-ui/icons";
import {Button} from "@heroui/react";
import {useEffect, useRef, useState} from "react";

import {ShaderMap} from "@/components/shader-map";
import type {MapType, ShaderMapHandle, Uniforms} from "@/components/shader-map";
import {Panel, SelectField} from "@/components/ui";
import {HILAL_FRAGMENT_SHADER} from "@/lib/astro/shaders";

import {DaySwitch, HilalMonthShell} from "../hilal-month-shell";
import type {HilalMonthContext} from "../hilal-month-shell";

type Fragment = {
  eot: number;
  hp: number;
  SHa: number[];
  SDec: number[];
  MHa: number[];
  MDec: number[];
  EqTime: number[];
};

function HilalMap({hilal, monthName}: HilalMonthContext) {
  const mapRef = useRef<ShaderMapHandle>(null);
  const [day, setDay] = useState(0);
  const [scale, setScale] = useState(100);
  const [type, setType] = useState<Extract<MapType, "mer" | "globe">>("mer");
  const [uniforms] = useState<Uniforms>(() => ({
    eot: {value: 0},
    hp: {value: 0},
    altitude: {value: 3},
    elongation: {value: 6.4},
    SHa: {value: [0, 0, 0, 0]},
    SDec: {value: [0, 0, 0, 0]},
    MHa: {value: [0, 0, 0, 0]},
    MDec: {value: [0, 0, 0, 0]},
    EqTime: {value: [0, 0, 0, 0]},
  }));

  useEffect(() => {
    const f = hilal.fragment(day) as Fragment;
    uniforms.eot.value = f.eot;
    uniforms.hp.value = f.hp;
    uniforms.SHa.value = f.SHa;
    uniforms.SDec.value = f.SDec;
    uniforms.MHa.value = f.MHa;
    uniforms.MDec.value = f.MDec;
    uniforms.EqTime.value = f.EqTime;
    mapRef.current?.render();
  }, [hilal, day, uniforms]);

  return (
    <Panel
      title={<DaySwitch value={day} onChange={setDay} />}
      tools={
        <Button
          size="sm"
          variant="secondary"
          onPress={() => mapRef.current?.downloadPNG(`peta-hilal-${monthName}-${day}.png`)}
        >
          <ArrowDownToLine />
          Simpan PNG
        </Button>
      }
    >
      <div className="mb-4 grid items-end gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-sm">
          Ukuran ({scale}%)
          <input
            className="accent-accent"
            max={100}
            min={20}
            type="range"
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
          />
        </label>
        <SelectField
          label="Proyeksi"
          options={[
            {id: "mer", label: "Mercator"},
            {id: "globe", label: "Globe"},
          ]}
          value={type}
          onChange={setType}
        />
      </div>
      <ShaderMap
        ref={mapRef}
        fragmentShader={HILAL_FRAGMENT_SHADER}
        scale={scale}
        type={type}
        uniforms={uniforms}
      />
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
        <li className="flex items-center gap-2">
          <span className="inline-block size-3 rounded-sm bg-[rgb(0,255,0)]" /> Batas elongasi 6,4° (altitude &gt; 3°)
        </li>
        <li className="flex items-center gap-2">
          <span className="inline-block size-3 rounded-sm bg-[rgb(204,204,0)]" /> Garis kontur altitude tiap 1°
        </li>
        <li className="flex items-center gap-2">
          <span className="inline-block size-3 rounded-sm bg-[rgb(180,90,90)]" /> Altitude &gt; 0°
        </li>
        <li>Terang: memenuhi altitude &gt; 3° &amp; elongasi &gt; 6,4°</li>
      </ul>
    </Panel>
  );
}

export function HilalMapView() {
  return <HilalMonthShell tab="map">{(ctx) => <HilalMap {...ctx} />}</HilalMonthShell>;
}
