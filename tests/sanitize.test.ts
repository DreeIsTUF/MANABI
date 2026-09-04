import { describe, it, expect } from "vitest";
import { sanitizeText, sanitizeRequired, clampInt } from "../lib/sanitize";

describe("sanitizeText", () => {
  it("trims surrounding whitespace", () => {
    expect(sanitizeText("  hello  ")).toBe("hello");
  });
  it("strips control chars but keeps newline and tab", () => {
    const withCtrl =
      "a" + String.fromCharCode(0) + "b" + String.fromCharCode(7) + "c";
    expect(sanitizeText(withCtrl)).toBe("abc");
    expect(sanitizeText("a\nb\tc")).toBe("a\nb\tc");
  });
  it("enforces max length", () => {
    expect(sanitizeText("abcdef", 3)).toBe("abc");
  });
});

describe("sanitizeRequired", () => {
  it("returns null for empty/whitespace-only", () => {
    expect(sanitizeRequired("   ")).toBeNull();
  });
  it("returns the cleaned value otherwise", () => {
    expect(sanitizeRequired("  x ")).toBe("x");
  });
});

describe("clampInt", () => {
  it("passes through in-range", () => {
    expect(clampInt("5", 0, 10, 1)).toBe(5);
  });
  it("clamps out-of-range", () => {
    expect(clampInt(999, 0, 10, 1)).toBe(10);
    expect(clampInt(-5, 0, 10, 1)).toBe(0);
  });
  it("falls back on non-numbers", () => {
    expect(clampInt("abc", 0, 10, 7)).toBe(7);
  });
});
