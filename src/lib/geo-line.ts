/** Geometri bola untuk garis di peta: titik tujuan dari azimut & jarak, dan lingkaran besar. */

const R = 6371; // km
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Titik tujuan dari (lat, lon) sejauh `km` pada azimut `az` (bola). */
export function destination(lat: number, lon: number, az: number, km: number): [number, number] {
  const d = km / R;
  const φ1 = rad(lat);
  const λ1 = rad(lon);
  const θ = rad(az);
  const φ2 = Math.asin(Math.sin(φ1) * Math.cos(d) + Math.cos(φ1) * Math.sin(d) * Math.cos(θ));
  const λ2 = λ1 + Math.atan2(Math.sin(θ) * Math.sin(d) * Math.cos(φ1), Math.cos(d) - Math.sin(φ1) * Math.sin(φ2));
  return [deg(φ2), deg(λ2)];
}

/** Titik-titik lingkaran besar dari a ke b (interpolasi sferis). */
export function greatCircle(a: {lat: number; lon: number}, b: {lat: number; lon: number}, n = 128): [number, number][] {
  const toVec = (p: {lat: number; lon: number}) => [
    Math.cos(rad(p.lat)) * Math.cos(rad(p.lon)),
    Math.cos(rad(p.lat)) * Math.sin(rad(p.lon)),
    Math.sin(rad(p.lat)),
  ];
  const va = toVec(a);
  const vb = toVec(b);
  const omega = Math.acos(Math.min(1, Math.max(-1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2])));
  if (omega < 1e-9) {
    return [[a.lat, a.lon]];
  }
  const points: [number, number][] = [];
  let prevLon = a.lon;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const s1 = Math.sin((1 - t) * omega) / Math.sin(omega);
    const s2 = Math.sin(t * omega) / Math.sin(omega);
    const x = s1 * va[0] + s2 * vb[0];
    const y = s1 * va[1] + s2 * vb[1];
    const z = s1 * va[2] + s2 * vb[2];
    let lon = deg(Math.atan2(y, x));
    // Jaga garis tetap menyambung bila melintasi antimeridian.
    while (lon - prevLon > 180) {
      lon -= 360;
    }
    while (lon - prevLon < -180) {
      lon += 360;
    }
    prevLon = lon;
    points.push([deg(Math.atan2(z, Math.hypot(x, y))), lon]);
  }
  return points;
}

