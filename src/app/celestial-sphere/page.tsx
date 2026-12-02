import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {CelestialSphereView} from "./celestial-sphere-view";

export const metadata: Metadata = {title: "Bola Langit"};

export default function CelestialSpherePage() {
  return (
    <ClientView>
      <CelestialSphereView />
    </ClientView>
  );
}
