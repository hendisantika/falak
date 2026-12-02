import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {DynamicMarker} from "@/components/dynamic-marker";

import {hilalMetadata} from "../metadata";

import {HilalKastnerView} from "./hilal-kastner-view";

export function generateMetadata({params}: PageProps<"/hilal/[month]/kastner">): Promise<Metadata> {
  return hilalMetadata(params, " — Kurva Kastner");
}

export default function HilalKastnerPage() {
  return (
    <>
      <DynamicMarker />
      <ClientView>
        <HilalKastnerView />
      </ClientView>
    </>
  );
}
