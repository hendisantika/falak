/** Ambil angka dari query string; null bila kosong/tidak valid. */
export function queryNumber(params: URLSearchParams, key: string): number | null {
  const raw = params.get(key);
  if (raw === null || raw.trim() === "") {
    return null;
  }
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

/** Bangun URL `path?k=v` dari objek (nilai kosong diabaikan). */
export function withQuery(path: string, query: Record<string, string | number | null | undefined>): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== null && v !== undefined && v !== "") {
      params.set(k, String(v));
    }
  }
  const q = params.toString();
  return q ? `${path}?${q}` : path;
}
