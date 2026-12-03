/**
 * Pencarian tempat bebas (geocoding) + ketinggian + timezone.
 *
 * - Pencarian: Photon (https://photon.komoot.io), berbasis OpenStreetMap,
 *   memang ditujukan untuk autocomplete (Nominatim melarang autocomplete).
 * - Ketinggian: Open-Meteo Elevation API (tanpa API key).
 * - Timezone: diambil dari kota terdekat di data lokasi bawaan.
 */
import {ALL_LOCATIONS, TIMEZONES} from "@/lib/astro/data";

export type Place = {
  /** Kunci unik untuk ListBox. */
  id: string;
  /** Nama tempat, mis. "Bojongsoang". */
  name: string;
  /** Nama lengkap, mis. "Bojongsoang, Kabupaten Bandung, Jawa Barat". */
  label: string;
  lat: number;
  lon: number;
};

type PhotonFeature = {
  geometry: {coordinates: [number, number]};
  properties: {
    osm_type?: string;
    osm_id?: number;
    osm_key?: string;
    name?: string;
    street?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
    countrycode?: string;
  };
};

/** Tempat administratif/pemukiman didahulukan daripada jalan atau bangunan. */
const KEY_RANK: Record<string, number> = {place: 0, boundary: 1, landuse: 2, amenity: 3, building: 4, highway: 5};

function buildLabel(p: PhotonFeature["properties"]): string {
  const parts = [p.name, p.district, p.city, p.county, p.state];
  if (p.countrycode && p.countrycode !== "ID") {
    parts.push(p.country);
  }
  const seen = new Set<string>();
  return parts
    .filter((x): x is string => !!x && !seen.has(x.toLowerCase()) && !!seen.add(x.toLowerCase()))
    .join(", ");
}

/** Nama tempat untuk satu titik (reverse geocoding Photon); null bila tidak ditemukan/gagal. */
export async function reversePlace(lat: number, lon: number, signal?: AbortSignal): Promise<string | null> {
  const params = new URLSearchParams({lat: String(lat), lon: String(lon), lang: "default", limit: "1"});
  try {
    const res = await fetch(`https://photon.komoot.io/reverse?${params}`, {signal});
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as {features: PhotonFeature[]};
    const p = data.features[0]?.properties;
    if (!p) {
      return null;
    }
    // Titik di jalan/bangunan tanpa nama: pakai nama jalan atau wilayah.
    const label = buildLabel({...p, name: p.name ?? p.street});
    return label || null;
  } catch {
    return null;
  }
}

export async function searchPlaces(
  query: string,
  bias: {lat: number; lon: number},
  signal?: AbortSignal,
): Promise<Place[]> {
  const params = new URLSearchParams({
    q: query,
    limit: "12",
    // nama lokal (mis. "Jawa Barat"), bukan mengikuti bahasa browser ("West Java")
    lang: "default",
    lat: String(bias.lat),
    lon: String(bias.lon),
  });
  const res = await fetch(`https://photon.komoot.io/api/?${params}`, {signal});
  if (!res.ok) {
    throw new Error(`Pencarian gagal (HTTP ${res.status}).`);
  }
  const data = (await res.json()) as {features: PhotonFeature[]};

  const byLabel = new Map<string, Place & {rank: number}>();
  for (const f of data.features) {
    const p = f.properties;
    if (!p.name) {
      continue;
    }
    const label = buildLabel(p);
    const rank = KEY_RANK[p.osm_key ?? ""] ?? 9;
    const prev = byLabel.get(label);
    if (!prev || rank < prev.rank) {
      const [lon, lat] = f.geometry.coordinates;
      byLabel.set(label, {
        id: `${p.osm_type ?? "x"}${p.osm_id ?? label}`,
        name: p.name,
        label,
        lat: Number(lat.toFixed(6)),
        lon: Number(lon.toFixed(6)),
        rank,
      });
    }
  }
  return [...byLabel.values()]
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 8)
    .map((p) => ({id: p.id, name: p.name, label: p.label, lat: p.lat, lon: p.lon}));
}

/** Ketinggian (meter) dari Open-Meteo; null bila gagal. */
export async function fetchElevation(lat: number, lon: number): Promise<number | null> {
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`);
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as {elevation?: number[]};
    const h = data.elevation?.[0];
    return typeof h === "number" && Number.isFinite(h) ? Math.max(0, Math.round(h)) : null;
  } catch {
    return null;
  }
}

/** Timezone dari kota terdekat di data bawaan (cukup akurat untuk Indonesia). */
export function nearestTimezone(lat: number, lon: number): {timezone: string; offset: number} | null {
  let best: (typeof ALL_LOCATIONS)[number] | null = null;
  let bestD = Infinity;
  const cosLat = Math.cos((lat * Math.PI) / 180);
  for (const l of ALL_LOCATIONS) {
    const dLat = l.lat - lat;
    const dLon = (l.lon - lon) * cosLat;
    const d = dLat * dLat + dLon * dLon;
    if (d < bestD) {
      bestD = d;
      best = l;
    }
  }
  if (!best) {
    return null;
  }
  const tz = TIMEZONES.find((t) => t.id === best.zone_name);
  return tz ? {timezone: tz.id, offset: tz.offset} : null;
}
