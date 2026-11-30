import { describe, expect, it } from "vitest";
import { mergeSpans } from "../src/detect/merge";
import type { Span } from "../src/state/types";
const span = (id: string, start: number, end: number, category: Span["category"]): Span => ({
  id,
  start,
  end,
  category,
  source: "regex",
  enabled: true,
});
describe("mergeSpans", () => {
  it("keeps the longer overlapping span and the more specific equal-length span", () => {
    expect(
      mergeSpans([
        span("short", 0, 4, "NAME"),
        span("long", 0, 8, "ADDRESS"),
        span("specific", 10, 14, "EMAIL"),
        span("generic", 10, 14, "OTHER"),
      ]).map((s) => s.id),
    ).toEqual(["long", "specific"]);
  });
  it("retains adjacent spans", () =>
    expect(mergeSpans([span("a", 0, 2, "NAME"), span("b", 2, 5, "EMAIL")])).toHaveLength(2));
});
