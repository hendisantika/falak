import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {DynamicMarker} from "@/components/dynamic-marker";

import {hilalMetadata} from "../metadata";

import {HilalIdView} from "./hilal-id-view";

export function generateMetadata({params}: PageProps<"/hilal/[month]/id">): Promise<Metadata> {
  return hilalMetadata(params, " — Wilayah Indonesia");
}

export default function HilalIdPage() {
  return (
    <>
      <DynamicMarker />
      <ClientView>
        <HilalIdView />
      </ClientView>
    </>
  );
}
