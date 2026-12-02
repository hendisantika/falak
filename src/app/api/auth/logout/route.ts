import {NextResponse} from "next/server";

import {authEnabled, getSession} from "@/lib/server/auth";

/** Keluar: hapus cookie sesi. POST saja (cookie SameSite=Lax tidak terkirim dari POST lintas situs). */
export async function POST() {
  if (authEnabled()) {
    (await getSession()).destroy();
  }
  return new NextResponse(null, {status: 204});
}
