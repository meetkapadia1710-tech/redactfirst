import { describe, expect, it } from "vitest";
import { redact } from "../src/redact/redact";
import type { Span } from "../src/state/types";
const span = (start: number, end: number, category: Span["category"], enabled = true): Span => ({
  id: String(start) + "-" + String(end) + "-" + category,
  start,
  end,
  category,
  source: "manual",
  enabled,
});
describe("redact", () => {
  it("reuses exact repeated values and ignores disabled spans", () => {
    const text = "amy@x.io / amy@x.io";
    const first = text.indexOf("amy@x.io");
    const second = text.lastIndexOf("amy@x.io");
    const result = redact(text, [
      span(first, first + 8, "EMAIL"),
      span(second, second + 8, "EMAIL"),
      span(0, 3, "NAME", false),
    ]);
    expect(result.redactedText).toBe("[EMAIL_1] / [EMAIL_1]");
    expect(Object.keys(result.map)).toHaveLength(1);
  });
  it("handles adjacent spans and skips an overlapping span", () => {
    expect(
      redact("abcdef", [span(0, 2, "NAME"), span(2, 4, "PHONE"), span(3, 6, "EMAIL")]).redactedText,
    ).toBe("[NAME_1][PHONE_1]ef");
  });
  it("supports empty and long input and rejects reserved-token collisions", () => {
    expect(redact("", []).redactedText).toBe("");
    expect(redact("x".repeat(100000), []).redactedText).toHaveLength(100000);
    expect(() => redact("Already [NAME_1] here", [])).toThrow(/reserved redaction token/);
  });
});
