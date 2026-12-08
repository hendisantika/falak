import {describe, expect, test} from "bun:test";

import {RECENT_PAGE_SIZES, likePattern, parseRecentPaging} from "@/lib/stats-paging";

describe("parseRecentPaging", () => {
  test("bawaan 25 baris, halaman 1", () => {
    expect(parseRecentPaging(undefined, undefined)).toEqual({perPage: 25, page: 1, q: ""});
  });
  test("menerima 25/50/100/1000 dari URL", () => {
    for (const n of RECENT_PAGE_SIZES) {
      expect(parseRecentPaging(String(n), "3")).toEqual({perPage: n, page: 3, q: ""});
    }
  });
  test("ukuran tak dikenal & halaman tidak valid jatuh ke bawaan", () => {
    expect(parseRecentPaging("10", "0")).toEqual({perPage: 25, page: 1, q: ""});
    expect(parseRecentPaging("99999", "-2")).toEqual({perPage: 25, page: 1, q: ""});
    expect(parseRecentPaging("abc", "abc")).toEqual({perPage: 25, page: 1, q: ""});
    expect(parseRecentPaging("50", "2.7")).toEqual({perPage: 50, page: 2, q: ""});
  });
});

describe("pencarian pengguna", () => {
  test("kata kunci dipangkas, kosong bila tidak ada, dan dibatasi 100 karakter", () => {
    expect(parseRecentPaging("50", "2", "  Hendi ").q).toBe("Hendi");
    expect(parseRecentPaging(null, null).q).toBe("");
    expect(parseRecentPaging(null, null, ["a@b.c", "x"]).q).toBe("a@b.c");
    expect(parseRecentPaging(null, null, "x".repeat(150)).q).toHaveLength(100);
  });
  test("pola ILIKE meng-escape %, _ dan backslash", () => {
    expect(likePattern("hendi")).toBe("%hendi%");
    expect(likePattern("50%_a\\b")).toBe("%50\\%\\_a\\\\b%");
  });
});
