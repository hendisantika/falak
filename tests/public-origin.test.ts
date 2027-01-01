import {afterEach, describe, expect, test} from "bun:test";

import {publicOrigin} from "@/lib/server/public-origin";

const req = {nextUrl: {origin: "https://0.0.0.0:3000"}};

describe("publicOrigin", () => {
  afterEach(() => {
    delete process.env.APP_URL;
  });

  test("tanpa APP_URL memakai origin request (Vercel)", () => {
    expect(publicOrigin(req)).toBe("https://0.0.0.0:3000");
  });

  test("APP_URL menimpa host internal (VPS), garis miring akhir dibuang", () => {
    process.env.APP_URL = "https://times.persis.or.id/";
    expect(publicOrigin(req)).toBe("https://times.persis.or.id");
  });

  test("APP_URL kosong diabaikan", () => {
    process.env.APP_URL = "  ";
    expect(publicOrigin(req)).toBe("https://0.0.0.0:3000");
  });
});
