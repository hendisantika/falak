import {connection, NextResponse} from "next/server";

import {authEnabled, getSession, isAdmin, recordActivity} from "@/lib/server/auth";

/**
 * Status login untuk header aplikasi. Dipanggil sekali per pemuatan aplikasi, sekaligus mencatat
 * aktivitas harian user (DAU).
 */
export async function GET() {
  // Selalu dinamis: status login & env dibaca per request, bukan saat build.
  await connection();
  const headers = {"cache-control": "private, no-store"};
  if (!authEnabled()) {
    return NextResponse.json({enabled: false, user: null, admin: false}, {headers});
  }
  const session = await getSession();
  let user = session.user ?? null;
  if (user) {
    try {
      if (!(await recordActivity(user.id))) {
        // Akun sudah dihapus dari database: akhiri sesinya.
        session.destroy();
        user = null;
      }
    } catch (e) {
      console.error("[auth] gagal mencatat aktivitas", e);
    }
  }
  return NextResponse.json({enabled: true, user, admin: isAdmin(user?.email)}, {headers});
}
