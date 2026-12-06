import {describe, expect, test} from "bun:test";

import {RECENT_PAGE_SIZES, parseRecentPaging} from "@/lib/stats-paging";

describe("parseRecentPaging", () => {
  test("bawaan 25 baris, halaman 1", () => {
    expect(parseRecentPaging(undefined, undefined)).toEqual({perPage: 25, page: 1});
  });
  test("menerima 25/50/100/1000 dari URL", () => {
    for (const n of RECENT_PAGE_SIZES) {
      expect(parseRecentPaging(String(n), "3")).toEqual({perPage: n, page: 3});
    }
  });
  test("ukuran tak dikenal & halaman tidak valid jatuh ke bawaan", () => {
    expect(parseRecentPaging("10", "0")).toEqual({perPage: 25, page: 1});
    expect(parseRecentPaging("99999", "-2")).toEqual({perPage: 25, page: 1});
    expect(parseRecentPaging("abc", "abc")).toEqual({perPage: 25, page: 1});
    expect(parseRecentPaging("50", "2.7")).toEqual({perPage: 50, page: 2});
  });
});
