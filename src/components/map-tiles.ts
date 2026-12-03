/** Lapisan ubin peta Leaflet bersama (Peta Kiblat, Jarak Safar). */

export type TileLayerKey = "street" | "satellite";

export const TILES: Record<TileLayerKey, {url: string; attribution: string; maxNativeZoom: number}> = {
  street: {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxNativeZoom: 19,
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Citra &copy; Esri, Maxar, Earthstar Geographics",
    maxNativeZoom: 19,
  },
};

