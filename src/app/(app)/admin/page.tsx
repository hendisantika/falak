import type {Metadata} from "next";
import {connection} from "next/server";
import {Suspense} from "react";

import {Loading} from "@/components/browser-only";
import {PageHeader, Panel} from "@/components/ui";
import {authEnabled, currentUser, isAdmin} from "@/lib/server/auth";
import {userStats} from "@/lib/server/stats";
import {parseRecentPaging} from "@/lib/stats-paging";

import {AdminStatsView} from "./admin-stats-view";

export const metadata: Metadata = {title: "Statistik Pengguna", robots: {index: false, follow: false}};

function Notice({children}: {children: React.ReactNode}) {
  return (
    <Panel title="Akses terbatas">
      <div className="text-sm">{children}</div>
    </Panel>
  );
}

/** Membaca cookie sesi, jadi dirender saat request di dalam <Suspense>. */
async function AdminContent({searchParams}: {searchParams: PageProps<"/admin">["searchParams"]}) {
  await connection();
  if (!authEnabled()) {
    return (
      <Notice>
        Login belum dikonfigurasi. Set environment variable <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code>,{" "}
        <code>SESSION_PASSWORD</code> (≥ 32 karakter), <code>DATABASE_URL</code>, dan <code>ADMIN_EMAILS</code>.
      </Notice>
    );
  }
  const user = await currentUser();
  if (!user) {
    return (
      <Notice>
        Halaman ini hanya untuk admin.{" "}
        <a className="font-medium text-zamrud underline" href="/api/auth/login?next=/admin">
          Masuk dengan Google
        </a>
        .
      </Notice>
    );
  }
  if (!isAdmin(user.email)) {
    return <Notice>Akun {user.email} bukan admin.</Notice>;
  }
  const {per, page, q} = await searchParams;
  return <AdminStatsView stats={await userStats(parseRecentPaging(per, page, q))} />;
}

export default function AdminPage({searchParams}: PageProps<"/admin">) {
  return (
    <>
      <PageHeader title="Statistik Pengguna" />
      <Suspense fallback={<Loading />}>
        <AdminContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
