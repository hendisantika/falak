import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {DynamicMarker} from "@/components/dynamic-marker";

import {hilalMetadata} from "./metadata";

import {HilalLocalView} from "./hilal-local-view";

export function generateMetadata({params}: PageProps<"/hilal/[month]">): Promise<Metadata> {
  return hilalMetadata(params, "");
}

export default function HilalLocalPage() {
  return (
    <>
      <DynamicMarker />
      <ClientView>
        <HilalLocalView />
      </ClientView>
    </>
  );
}
