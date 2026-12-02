/**
 * Koordinat pengamat & konstanta sudut. Perhitungan astronomi memakai @persislabs/persis-times.
 */
const {abs, PI} = Math;

export const D2R = PI / 180;
export const R2D = 180 / PI;

export class Globe {
    constructor(lon, lat, height) {
        let o = {};
        if (typeof lon === 'object') {
            o = lon;
        }
        this.lon = o.lon || lon;
        this.lat = o.lat || lat;
        this.height = o.height || height || 0;
    }

    toString() {
        let lat = this.lat * R2D;
        let lon = this.lon * R2D;
        return `${abs(lat)} ${lat > 0 ? 'N' : 'S'}, ${abs(lon)} ${lon > 0 ? 'W' : 'E'}`;
    }

    toLoc() {
        return {
            lon: -this.lon * R2D,
            lat: this.lat * R2D,
            height: this.height,
        }
    }

    static fromLoc(loc) {
        return new Globe(-(loc.lon || 0) * D2R, (loc.lat || 0) * D2R, loc.height || 0);
    }
}
