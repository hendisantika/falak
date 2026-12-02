import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {DynamicMarker} from "@/components/dynamic-marker";

import {hilalMetadata} from "../metadata";

import {HilalCurveView} from "./hilal-curve-view";

export function generateMetadata({params}: PageProps<"/hilal/[month]/curve">): Promise<Metadata> {
  return hilalMetadata(params, " — Kurva Visibilitas");
}

export default function HilalCurvePage() {
  return (
    <>
      <DynamicMarker />
      <ClientView>
        <HilalCurveView />
      </ClientView>
    </>
  );
}
