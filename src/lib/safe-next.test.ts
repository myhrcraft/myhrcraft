import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/safe-next";

describe("safeNext", () => {
  it("keeps paths on this site", () => {
    expect(safeNext("/en/dashboard")).toBe("/en/dashboard");
    expect(safeNext("/admin")).toBe("/admin");
    expect(safeNext("/en/checkout?type=BATCH&id=abc")).toBe("/en/checkout?type=BATCH&id=abc");
  });

  it("refuses anything that could leave the site", () => {
    for (const bad of [
      "https://evil.com",
      "//evil.com",
      "/\\evil.com",
      "/\\/evil.com",
      "/\t/evil.com",
      "/\n/evil.com",
      "\\\\evil.com",
      "javascript:alert(1)",
      "evil.com",
      "",
      null,
      undefined,
    ]) {
      expect(safeNext(bad), String(bad)).toBeNull();
    }
  });
});
