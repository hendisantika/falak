import {AppShell} from "@/components/app-shell";

/** Halaman aplikasi (dashboard & semua fitur) dengan sidebar; tamu diarahkan ke landing oleh proxy.ts. */
export default function AppLayout({children}: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
