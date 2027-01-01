import {connection, NextResponse} from "next/server";
import type {NextRequest} from "next/server";

import {authEnabled, getSession, OAUTH_COOKIE, safeNext, upsertUser} from "@/lib/server/auth";
import type {GoogleProfile} from "@/lib/server/auth";
import {publicOrigin} from "@/lib/server/public-origin";

function fail(req: NextRequest, reason: string) {
  const res = NextResponse.redirect(new URL(`/?login=gagal&alasan=${encodeURIComponent(reason)}`, publicOrigin(req)));
  res.cookies.delete({name: OAUTH_COOKIE, path: "/api/auth"});
  return res;
}

/** Callback Google: tukar code → token, ambil profil, simpan user, buat sesi. */
export async function GET(req: NextRequest) {
  await connection();
  if (!authEnabled()) {
    return NextResponse.json({error: "Login belum dikonfigurasi."}, {status: 404});
  }
  const params = req.nextUrl.searchParams;
  if (params.get("error")) {
    return fail(req, params.get("error") === "access_denied" ? "dibatalkan" : "google");
  }
  let saved: {state: string; verifier: string; next: string};
  try {
    saved = JSON.parse(req.cookies.get(OAUTH_COOKIE)?.value ?? "");
  } catch {
    return fail(req, "sesi-kedaluwarsa");
  }
  const code = params.get("code");
  if (!code || params.get("state") !== saved.state) {
    return fail(req, "state");
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {"content-type": "application/x-www-form-urlencoded"},
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${publicOrigin(req)}/api/auth/callback`,
        grant_type: "authorization_code",
        code_verifier: saved.verifier,
      }),
    });
    if (!tokenRes.ok) {
      return fail(req, "token");
    }
    const {access_token} = (await tokenRes.json()) as {access_token: string};
    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {headers: {authorization: `Bearer ${access_token}`}});
    if (!infoRes.ok) {
      return fail(req, "profil");
    }
    const info = (await infoRes.json()) as GoogleProfile & {email_verified?: boolean};
    if (!info.sub || !info.email || info.email_verified === false) {
      return fail(req, "email");
    }
    const user = await upsertUser(info);
    const session = await getSession();
    session.user = user;
    await session.save();
  } catch (e) {
    console.error("[auth] callback gagal", e);
    return fail(req, "server");
  }

  const res = NextResponse.redirect(new URL(safeNext(saved.next), publicOrigin(req)));
  res.cookies.delete({name: OAUTH_COOKIE, path: "/api/auth"});
  return res;
}
