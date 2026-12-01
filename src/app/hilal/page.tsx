import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {HilalListView} from "./hilal-list-view";

export const metadata: Metadata = {title: "Hilal"};

export default function HilalPage() {
  return (
    <ClientView>
      <HilalListView />
    </ClientView>
  );
}
