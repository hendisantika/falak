/**
 * Helper waktu & format angka.
 *
 * Pengganti prototype extension (Number.prototype / String.prototype /
 * Date.prototype) dari project hijriah (plugins/format.js) dalam bentuk
 * fungsi murni.
 */
import julian from 'astronomia/julian';

const {abs, floor} = Math;
const T0_GREGORIAN = -12219292800000; // 1582-10-15
const JD0_GREGORIAN = 2299160.5;
const MS_DAY = 86400000;

const ZONE_REGEX1 = /(\d+:\d+(:[\d.]+)?)\s*(GMT|UTC|Z)?((\+|-)(\d\d:?\d\d))$/;
const ZONE_REGEX2 = /(\d+:\d+(:[\d.]+)?)\s*(GMT|UTC|Z)$/;

const ARABS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/**
 * Teks rata tengah dengan panjang tertentu.
 * @param {string} str
 * @param {number} length
 * @param {string} [ch]
 * @returns {string}
 */
export function padMiddle(str, length, ch = ' ') {
    const s = String(str).trim();
    const n = (length + s.length) / 2;
    return s.padEnd(n, ch).padStart(length, ch);
}

/**
 * @param {number} value
 * @param {number} format 0: h m s, 1: ° ' ", 2: ʰ ᵐ ˢ, 3: h:m:s
 * @param {number} fixed
 * @param {boolean} compact
 * @returns {string}
 */
function hmsFormat(value, format, fixed = 2, compact = false) {
    const neg = value < 0;
    value = abs(value);
    const d = floor(value);
    let m = floor((value - d) * 60);
    const s = ((value - d - m / 60) * 3600).toFixed(fixed);
    const s2 = parseFloat(s) < 10 ? '0' + s : s;

    let result;
    if (compact && d === 0 && m === 0) {
        result = `${s}s`;
    } else if (compact && d === 0) {
        result = `${m}m${s2}s`;
    } else {
        const mm = (m < 10 ? '0' : '') + m;
        result = `${d}h${mm}m${s2}s`;
    }
    switch (format) {
        case 1:
            result = result.replace('h', '°').replace('m', "'").replace('s', '"');
            break;
        case 2:
            result = result.replace('h', 'ʰ').replace('m', 'ᵐ').replace('s', 'ˢ');
            break;
        case 3:
            result = result.replace('h', ':').replace('m', ':').replace('s', '');
            break;
    }
    return (neg ? '-' : '') + result;
}

/** Derajat desimal → 12°34'56.78" */
export function dms(value, fixed = 2, compact = false) {
    return hmsFormat(value, 1, fixed, compact);
}

/** Jam desimal → 1h02m03.45s */
export function hms(value, fixed = 2, compact = false) {
    return hmsFormat(value, 0, fixed, compact);
}

/** Jam desimal → 1ʰ02ᵐ03.45ˢ */
export function hms2(value, fixed = 2, compact = false) {
    return hmsFormat(value, 2, fixed, compact);
}

/** Jam desimal → 1:02:03.45 */
export function asTime(value, fixed = 2, compact = false) {
    return hmsFormat(value, 3, fixed, compact);
}

/**
 * Angka → angka Arab (٠١٢٣...).
 * @param {number} value
 * @param {number} [fixed]
 */
export function toArab(value, fixed) {
    const s = fixed ? value.toFixed(fixed) : value.toString();
    return s.replace(/\d/g, (m) => ARABS[parseInt(m, 10)]);
}

/**
 * Format angka secara "ilmiah" mengikuti jumlah digit.
 * @param {number} value
 * @param {number} digit
 * @param {number} [f]
 */
export function toScientific(value, digit, f) {
    const n = Math.log10(Math.abs(value));
    if (n > digit) {
        return value.toExponential(digit);
    } else if (n < -3) {
        return value.toExponential(f || 6);
    } else if (n < 0) {
        return value.toFixed(Math.min(100, Math.floor((f || 6) - n)));
    }
    return value.toFixed(Math.max(0, Math.floor(digit - n)));
}

/**
 * Date → Julian Day.
 * @param {Date} date
 * @returns {number}
 */
export function dateToJD(date) {
    const t = date.getTime();
    if (t >= T0_GREGORIAN) {
        return JD0_GREGORIAN + (t - T0_GREGORIAN) / MS_DAY;
    }
    return new julian.Calendar().fromDate(date).toJD();
}

/**
 * Julian Day → Date.
 * @param {number} jd
 * @returns {Date}
 */
export function jdToDate(jd) {
    if (jd >= JD0_GREGORIAN) {
        return new Date((jd - JD0_GREGORIAN) * MS_DAY + T0_GREGORIAN + 1);
    }
    return new julian.Calendar().fromJD(jd + 1 / MS_DAY).toDate();
}

/**
 * Julian Day → kalender {year, month, day}.
 * @param {number} jd
 * @returns {{year: number, month: number, day: number}}
 */
export function jdToCalendar(jd) {
    return julian.JDToCalendar(jd, jd < JD0_GREGORIAN);
}

/**
 * Parse string waktu (UT) → Date. Mendukung "JD 2451545.0",
 * "YYYY-MM-DD", "YYYY-MM-DD HH:mm:ss", dan zona "+07:00" / "UTC".
 * @param {string} value
 * @returns {Date | false}
 */
export function strToDate(value) {
    if (!value) {
        return false;
    }
    let str = String(value).trim();
    const m = str.match(/^JD\s+([\d.]+)/i);
    if (m && m[1]) {
        return jdToDate(parseFloat(m[1]));
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        str += 'T00:00:00Z';
    } else if (ZONE_REGEX1.test(str)) {
        str = str.replace(ZONE_REGEX1, '$1$4');
    } else if (ZONE_REGEX2.test(str)) {
        str = str.replace(ZONE_REGEX2, '$1Z');
    } else {
        str += 'Z';
    }
    str = str.replace(/^(\d{4}-\d{2}-\d{2})\s+/, '$1T');
    const date = new Date(str);
    return isNaN(date.getTime()) ? false : date;
}

/**
 * Parse string waktu (UT) → Julian Day.
 * @param {string} value
 * @returns {number | false}
 */
export function strToJD(value) {
    const date = strToDate(value);
    return date ? dateToJD(date) : false;
}
