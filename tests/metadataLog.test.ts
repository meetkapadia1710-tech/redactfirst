import { describe, expect, it } from "vitest";
import { buildMetadata } from "../src/log/metadataLog";
import { sampleResume } from "../src/samples/sampleResume";
import { detectRegex } from "../src/detect/regexDetector";
describe("metadata log payload", () => {
  it("contains only approved metadata and no sample resume text or long string fields", () => {
    const payload = buildMetadata({
      uid: "user-123",
      route: "on-device",
      counts: { EMAIL: 1, PHONE: 1 },
      reducedProtection: false,
    });
    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain(sampleResume);
    const originalValues = [
      "Aarav Mehta",
      ...detectRegex(sampleResume).map((span) => sampleResume.slice(span.start, span.end)),
    ];
    for (const value of originalValues) expect(serialized).not.toContain(value);
    expect(
      Object.values(payload)
        .filter((v): v is string => typeof v === "string")
        .every((v) => v.length <= 40),
    ).toBe(true);
    expect(Object.keys(payload).sort()).toEqual(
      ["appVersion", "counts", "promptVersion", "reducedProtection", "route", "uid"].sort(),
    );
  });
});
