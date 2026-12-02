import type {Metadata} from "next";

import {HIJRI_ID} from "@/app/(app)/solar-eclipse/eclipse-shared";

export async function lunarMetadata(params: Promise<{id: string}>, suffix = ""): Promise<Metadata> {
  const {id} = await params;
  const h = decodeURIComponent(id).match(HIJRI_ID);
  return {title: h ? `Gerhana Bulan ${Number(h[2])}/${Number(h[1])} H${suffix}` : "Gerhana Bulan"};
}
