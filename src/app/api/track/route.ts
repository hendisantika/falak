import {connection, NextResponse} from "next/server";

import {featureOf} from "@/lib/features";
import {authEnabled, getSession, recordFeatureVisit} from "@/lib/server/auth";

/**
 * Catat kunjungan ke sebuah fitur (dipanggil AppShell saat pindah halaman). Hanya untuk user yang login;
 * yang disimpan cuma fitur (mis. "/hilal"), bukan URL lengkap atau parameternya.
 */
export async function POST(req: Request) {
  await connection();
  const none = new NextResponse(null, {status: 204});
  if (!authEnabled()) {
    return none;
  }
  const user = (await getSession()).user;
  if (!user) {
    return none;
  }
  let path = "";
  try {
    path = String(((await req.json()) as {path?: unknown}).path ?? "");
  } catch {
    return new NextResponse(null, {status: 400});
  }
  const feature = featureOf(path);
  if (feature) {
    try {
      await recordFeatureVisit(user.id, feature);
    } catch (e) {
      console.error("[track] gagal mencatat kunjungan fitur", e);
    }
  }
  return none;
}
