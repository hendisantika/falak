/** Fitur (halaman menu) yang dihitung kunjungannya untuk statistik /admin. */
import {MENU} from "@/lib/menu";

export const FEATURES: {href: string; label: string}[] = [
  {href: "/", label: "Beranda"},
  ...MENU.map((m) => ({href: m.href, label: m.label})),
  {href: "/setting", label: "Pengaturan"},
];

const LABELS = new Map(FEATURES.map((f) => [f.href, f.label]));

/** Fitur dari pathname, mis. "/hilal/1448-2/map" → "/hilal"; null bila bukan halaman fitur (admin, privasi, dll). */
export function featureOf(pathname: string): string | null {
  if (pathname === "/") {
    return "/";
  }
  const top = "/" + (pathname.split("/")[1] ?? "");
  return top !== "/" && LABELS.has(top) ? top : null;
}

export function featureLabel(href: string): string {
  return LABELS.get(href) ?? href;
}
