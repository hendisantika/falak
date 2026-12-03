import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {DynamicMarker} from "@/components/dynamic-marker";

import {eclipseMetadata} from "../metadata";

import {EclipseAnimationView} from "./eclipse-animation-view";

export function generateMetadata({params}: PageProps<"/solar-eclipse/[date]/animation">): Promise<Metadata> {
  return eclipseMetadata(params, " — Animasi");
}

export default function EclipseAnimationPage() {
  return (
    <>
      <DynamicMarker />
      <ClientView>
        <EclipseAnimationView />
      </ClientView>
    </>
  );
}
