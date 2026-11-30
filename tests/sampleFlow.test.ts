import { describe, expect, it, vi } from "vitest";
import { sampleResume } from "../src/samples/sampleResume";
import { detectRegex } from "../src/detect/regexDetector";
import { detectWithOnDeviceFallback } from "../src/ai/detectionFlow";
import { canSend, approvePayload, initialSession, sessionReducer } from "../src/state/session";
import { redact } from "../src/redact/redact";

const sdk = vi.hoisted(() => ({ getGenerativeModel: vi.fn() }));
vi.mock("firebase/ai", () => ({
  getGenerativeModel: sdk.getGenerativeModel,
  InferenceMode: {
    ONLY_ON_DEVICE: "only-on-device",
    PREFER_ON_DEVICE: "prefer-on-device",
    PREFER_IN_CLOUD: "prefer-in-cloud",
    ONLY_IN_CLOUD: "only-in-cloud",
  },
}));

describe("fake sample resume privacy flow", () => {
  it("finds email, phone, URLs, and an ID using regex detection", () => {
    const spans = detectRegex(sampleResume);
    const categories = spans.map((span) => span.category);
    expect(categories).toEqual(expect.arrayContaining(["EMAIL", "PHONE", "URL", "ID_NUMBER"]));
    expect(spans.map((span) => sampleResume.slice(span.start, span.end))).toEqual(
      expect.arrayContaining([
        "aarav.mehta@example.com",
        "+91 98765 43210",
        "linkedin.com/in/aarav-mehta",
        "github.com/aaravmehta",
        "ABCDE0000F",
      ]),
    );
  });

  it("uses regex-only when the device model is unavailable and stays blocked until approval", async () => {
    sdk.getGenerativeModel.mockClear();
    const onDeviceCall = vi.fn(async () => []);
    const result = await detectWithOnDeviceFallback(
      sampleResume,
      async () => "unavailable",
      onDeviceCall,
    );
    const redaction = redact(sampleResume, result.spans);
    const detectedState = {
      ...initialSession,
      original: sampleResume,
      spans: result.spans,
      modelStatus: result.modelStatus,
      reducedProtection: result.reducedProtection,
      detectionFinished: true,
    };

    expect(result.reducedProtection).toBe(true);
    expect(result.modelStatus).toBe("unavailable");
    expect(onDeviceCall).not.toHaveBeenCalled();
    expect(sdk.getGenerativeModel).not.toHaveBeenCalled();
    expect(await canSend(detectedState, redaction, true)).toBe(false);

    const approval = await approvePayload(redaction.redactedText);
    const approvedState = sessionReducer(detectedState, { type: "APPROVE", hash: approval.hash });
    expect(await canSend(approvedState, redaction, true)).toBe(true);
  });

  it("revokes approval after text, toggle, and manual-redaction changes", async () => {
    const spans = detectRegex(sampleResume);
    const redaction = redact(sampleResume, spans);
    const approval = await approvePayload(redaction.redactedText);
    const approved = {
      ...initialSession,
      original: sampleResume,
      spans,
      approvedPayloadHash: approval.hash,
      detectionFinished: true,
    };
    const manual = {
      id: "manual-test",
      start: 0,
      end: 5,
      category: "OTHER" as const,
      source: "manual" as const,
      enabled: true,
    };

    expect(
      sessionReducer(approved, { type: "SET_TEXT", text: `${sampleResume}!` }).approvedPayloadHash,
    ).toBeNull();
    expect(
      sessionReducer(approved, { type: "TOGGLE_SPAN", id: spans[0]!.id }).approvedPayloadHash,
    ).toBeNull();
    expect(
      sessionReducer(approved, { type: "ADD_MANUAL_SPAN", span: manual }).approvedPayloadHash,
    ).toBeNull();
  });
});
