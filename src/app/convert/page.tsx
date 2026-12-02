import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {ConvertView} from "./convert-view";

export const metadata: Metadata = {title: "Konversi Tanggal"};

export default function ConvertPage() {
  return (
    <ClientView>
      <ConvertView />
    </ClientView>
  );
}
