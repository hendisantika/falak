import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {DynamicMarker} from "@/components/dynamic-marker";

import {eclipseMetadata} from "../metadata";

import {EclipseMapView} from "./eclipse-map-view";

export function generateMetadata({params}: PageProps<"/solar-eclipse/[date]/map">): Promise<Metadata> {
  return eclipseMetadata(params, " — Peta");
}

export default function EclipseMapPage() {
  return (
    <>
      <DynamicMarker />
      <ClientView>
        <EclipseMapView />
      </ClientView>
    </>
  );
}
