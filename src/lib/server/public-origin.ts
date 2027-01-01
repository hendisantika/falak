/**
 * Origin publik situs untuk redirect & redirect_uri OAuth.
 * Di Vercel `req.nextUrl.origin` sudah benar. Di VPS (server standalone di balik nginx) origin request
 * berisi host internal (`0.0.0.0:3000`), jadi domain publik diambil dari env `APP_URL`.
 */
export function publicOrigin(req: {nextUrl: {origin: string}}): string {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, "");
  return configured || req.nextUrl.origin;
}
