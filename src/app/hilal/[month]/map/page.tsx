import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {DynamicMarker} from "@/components/dynamic-marker";

import {hilalMetadata} from "../metadata";

import {HilalMapView} from "./hilal-map-view";

export function generateMetadata({params}: PageProps<"/hilal/[month]/map">): Promise<Metadata> {
  return hilalMetadata(params, " — Peta");
}

export default function HilalMapPage() {
  return (
    <>
      <DynamicMarker />
      <ClientView>
        <HilalMapView />
      </ClientView>
    </>
  );
}
