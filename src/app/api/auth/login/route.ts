import {createHash, randomBytes} from "node:crypto";

import {connection, NextResponse} from "next/server";
import type {NextRequest} from "next/server";

import {authEnabled, OAUTH_COOKIE, safeNext} from "@/lib/server/auth";
import {publicOrigin} from "@/lib/server/public-origin";

const b64url = (buf: Buffer) => buf.toString("base64url");

/** Mulai login Google: simpan state + PKCE verifier di cookie singkat, lalu alihkan ke Google. */
export async function GET(req: NextRequest) {
  await connection();
  if (!authEnabled()) {
    return NextResponse.json({error: "Login belum dikonfigurasi."}, {status: 404});
  }
  const state = b64url(randomBytes(24));
  const verifier = b64url(randomBytes(32));
  const challenge = b64url(createHash("sha256").update(verifier).digest());
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: `${publicOrigin(req)}/api/auth/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  const res = NextResponse.redirect(url);
  res.cookies.set(OAUTH_COOKIE, JSON.stringify({state, verifier, next}), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 600,
  });
  return res;
}
