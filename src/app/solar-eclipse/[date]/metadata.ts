import type {Metadata} from "next";

export async function eclipseMetadata(params: Promise<{date: string}>, suffix = ""): Promise<Metadata> {
  const {date} = await params;
  const d = decodeURIComponent(date);
  return {title: /^\d{4}-\d{2}-\d{2}$/.test(d) ? `Gerhana Matahari ${d}${suffix}` : "Gerhana Matahari"};
}
