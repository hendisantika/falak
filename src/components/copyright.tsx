import Image from "next/image";

import {CopyrightYear} from "@/components/copyright-year";

/** "© 2026 PERSIS Times · DHR Pimpinan Pusat PERSIS & PERSIS Labs" + logo PERSIS Labs, untuk footer aplikasi & halaman publik. */
export function Copyright() {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1 gap-y-1">
      <span>
        <CopyrightYear /> PERSIS Times · Dewan Hisab &amp; Rukyat (DHR){" "}
        <a className="underline" href="https://persis.or.id" rel="noopener noreferrer" target="_blank">
          Pimpinan Pusat PERSIS
        </a>{" "}
        &amp;
      </span>
      <a
        aria-label="PERSIS Labs"
        className="inline-flex items-center rounded-md bg-white px-1 ring-1 ring-separator hover:ring-kuningan/60"
        href="https://s.id/persislabs"
        rel="noopener noreferrer"
        target="_blank"
        title="PERSIS Labs"
      >
        <Image unoptimized alt="PERSIS Labs" className="h-9 w-auto" height={246} src="/images/persis-labs.svg" width={437} />
      </a>
    </span>
  );
}
