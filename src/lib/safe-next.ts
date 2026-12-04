/** Path tujuan setelah login: hanya path internal. */
export function safeNext(next: string | null | undefined): string {
  // Hanya path internal. Parser URL menganggap backslash sama dengan "/" dan membuang tab/baris baru,
  // sehingga "/<backslash>example.com" atau "/<tab>/example.com" menjadi URL ke domain lain: tolak
  // karakter itu, lalu pastikan hasil parse tetap di origin yang sama.
  if (!next || !next.startsWith("/") || /[\\\u0000-\u001f\u007f]/.test(next)) {
    return "/";
  }
  const base = "https://falak.invalid";
  let url: URL;
  try {
    url = new URL(next, base);
  } catch {
    return "/";
  }
  if (url.origin !== base || url.pathname.startsWith("/api/")) {
    return "/";
  }
  return url.pathname + url.search + url.hash;
}
