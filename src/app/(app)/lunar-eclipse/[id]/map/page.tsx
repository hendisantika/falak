import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {DynamicMarker} from "@/components/dynamic-marker";

import {lunarMetadata} from "../metadata";

import {LunarMapView} from "./lunar-map-view";

export function generateMetadata({params}: PageProps<"/lunar-eclipse/[id]/map">): Promise<Metadata> {
  return lunarMetadata(params, " — Peta");
}

export default function LunarMapPage() {
  return (
    <>
      <DynamicMarker />
      <ClientView>
        <LunarMapView />
      </ClientView>
    </>
  );
}
