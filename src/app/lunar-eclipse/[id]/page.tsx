import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {DynamicMarker} from "@/components/dynamic-marker";

import {lunarMetadata} from "./metadata";

import {LunarInfoView} from "./lunar-info-view";

export function generateMetadata({params}: PageProps<"/lunar-eclipse/[id]">): Promise<Metadata> {
  return lunarMetadata(params);
}

export default function LunarInfoPage() {
  return (
    <>
      <DynamicMarker />
      <ClientView>
        <LunarInfoView />
      </ClientView>
    </>
  );
}
