import type {Metadata} from "next";

import {HIJRI_ID} from "../eclipse-shared";

export async function eclipseMetadata(params: Promise<{date: string}>, suffix = ""): Promise<Metadata> {
  const {date} = await params;
  const d = decodeURIComponent(date);
  const h = d.match(HIJRI_ID);
  if (h) {
    return {title: `Gerhana Matahari ${Number(h[2])}/${Number(h[1])} H${suffix}`};
  }
  return {title: /^\d{4}-\d{2}-\d{2}$/.test(d) ? `Gerhana Matahari ${d}${suffix}` : "Gerhana Matahari"};
}
