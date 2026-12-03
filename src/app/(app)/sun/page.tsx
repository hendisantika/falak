import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {SkyPage} from "@/components/sky-page";

export const metadata: Metadata = {title: "Posisi Matahari"};

export default function SunPage() {
  return (
    <ClientView>
      <SkyPage body="sun" />
    </ClientView>
  );
}
