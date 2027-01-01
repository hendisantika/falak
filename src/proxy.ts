/**
 * Gerbang login: tamu yang membuka "/" melihat landing page (rewrite ke /selamat-datang, URL tetap "/"),
 * halaman fitur lain diarahkan ke "/?next=…". /privasi, /tentang, dan /api/auth/* selalu terbuka.
 * Bila login belum dikonfigurasi (env kosong, mis. dev lokal), seluruh situs tetap terbuka.
 */
import {unsealData} from "iron-session";
import {NextResponse} from "next/server";
import type {NextRequest} from "next/server";

import {authEnabled, SESSION_COOKIE, SESSION_TTL} from "@/lib/server/auth-env";
import {publicOrigin} from "@/lib/server/public-origin";

const LANDING = "/selamat-datang";
const ALWAYS_OPEN = new Set(["/privasi", "/tentang"]);

async function isLoggedIn(req: NextRequest): Promise<boolean> {
  const sealed = req.cookies.get(SESSION_COOKIE)?.value;
  if (!sealed) {
    return false;
  }
  try {
    const data = await unsealData<{user?: {id: number}}>(sealed, {password: process.env.SESSION_PASSWORD!, ttl: SESSION_TTL});
    return Boolean(data.user?.id);
  } catch {
    return false;
  }
}

export async function proxy(req: NextRequest) {
  const {pathname, search} = req.nextUrl;
  if (!authEnabled() || ALWAYS_OPEN.has(pathname)) {
    return NextResponse.next();
  }
  const loggedIn = await isLoggedIn(req);
  if (pathname === LANDING) {
    return loggedIn ? NextResponse.redirect(new URL("/", publicOrigin(req))) : NextResponse.next();
  }
  if (loggedIn) {
    return NextResponse.next();
  }
  if (pathname === "/") {
    return NextResponse.rewrite(new URL(LANDING + search, req.url));
  }
  const url = new URL("/", publicOrigin(req));
  url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  // Lewati API, aset Next.js, dan file statis (ikon, gambar, audio adzan, dll).
  matcher: ["/((?!api/|_next/|.*\\.(?:ico|png|svg|jpg|jpeg|webp|gif|txt|xml|json|webmanifest|js|css|map|mp3)$).*)"],
};
