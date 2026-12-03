import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {DynamicMarker} from "@/components/dynamic-marker";

import {lunarMetadata} from "../metadata";

import {LunarAnimationView} from "./lunar-animation-view";

export function generateMetadata({params}: PageProps<"/lunar-eclipse/[id]/animation">): Promise<Metadata> {
  return lunarMetadata(params, " — Animasi");
}

export default function LunarAnimationPage() {
  return (
    <>
      <DynamicMarker />
      <ClientView>
        <LunarAnimationView />
      </ClientView>
    </>
  );
}
