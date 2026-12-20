import {describe, expect, test} from "bun:test";

import {adzanTimes, formatCountdown} from "@/lib/next-adzan";
import {DEFAULT_SETTINGS} from "@/lib/settings";

describe("hitung mundur adzan", () => {
  test("format HH:MM:SS dibulatkan ke atas", () => {
    expect(formatCountdown(0)).toBe("00:00:00");
    expect(formatCountdown(1)).toBe("00:00:01");
    expect(formatCountdown((1 * 3600 + 8 * 60 + 23) * 1000)).toBe("01:08:23");
    expect(formatCountdown(-5000)).toBe("00:00:00");
  });

  test("hanya lima waktu adzan, urut, sampai Subuh besok", () => {
    const now = Date.UTC(2026, 11, 20, 14, 0); // 21:00 WIB, setelah Isya
    const list = adzanTimes(now, DEFAULT_SETTINGS.location, DEFAULT_SETTINGS.prayer);
    expect(list.map((t) => t.key)).toEqual(["subuh", "zuhur", "asar", "magrib", "isya", "subuh", "zuhur", "asar", "magrib", "isya"]);
    expect(list.find((t) => t.time > now)?.key).toBe("subuh");
  });
});
