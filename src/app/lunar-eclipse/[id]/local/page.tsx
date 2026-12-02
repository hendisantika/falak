import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {DynamicMarker} from "@/components/dynamic-marker";

import {lunarMetadata} from "../metadata";

import {LunarLocalView} from "./lunar-local-view";

export function generateMetadata({params}: PageProps<"/lunar-eclipse/[id]/local">): Promise<Metadata> {
  return lunarMetadata(params, " — Lokal");
}

export default function LunarLocalPage() {
  return (
    <>
      <DynamicMarker />
      <ClientView>
        <LunarLocalView />
      </ClientView>
    </>
  );
}
