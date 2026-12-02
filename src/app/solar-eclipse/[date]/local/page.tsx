import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {DynamicMarker} from "@/components/dynamic-marker";

import {eclipseMetadata} from "../metadata";

import {EclipseLocalView} from "./eclipse-local-view";

export function generateMetadata({params}: PageProps<"/solar-eclipse/[date]/local">): Promise<Metadata> {
  return eclipseMetadata(params, " — Lokal");
}

export default function EclipseLocalPage() {
  return (
    <>
      <DynamicMarker />
      <ClientView>
        <EclipseLocalView />
      </ClientView>
    </>
  );
}
