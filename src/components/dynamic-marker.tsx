import {connection} from "next/server";
import {Suspense} from "react";

async function Connection() {
  await connection();
  return null;
}

/**
 * Menandai bahwa page sengaja dinamis (mis. generateMetadata membaca params),
 * tanpa memblokir static shell. Lihat docs generateMetadata → "dynamic marker".
 */
export function DynamicMarker() {
  return (
    <Suspense>
      <Connection />
    </Suspense>
  );
}
