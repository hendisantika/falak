import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {DynamicMarker} from "@/components/dynamic-marker";

import {eclipseMetadata} from "./metadata";

import {EclipseInfoView} from "./eclipse-info-view";

export function generateMetadata({params}: PageProps<"/solar-eclipse/[date]">): Promise<Metadata> {
  return eclipseMetadata(params, "");
}

export default function EclipseInfoPage() {
  return (
    <>
      <DynamicMarker />
      <ClientView>
        <EclipseInfoView />
      </ClientView>
    </>
  );
}
