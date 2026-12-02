import {PublicShell} from "@/components/public-shell";

/** Halaman publik (landing & kebijakan privasi) tanpa sidebar fitur. */
export default function PublicLayout({children}: LayoutProps<"/">) {
  return <PublicShell>{children}</PublicShell>;
}
