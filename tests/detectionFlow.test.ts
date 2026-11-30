import { describe, expect, it, vi } from "vitest";
import { InferenceMode } from "firebase/ai";
import { DETECTOR_INFERENCE_MODE } from "../src/ai/onDeviceDetector";
import { detectWithOnDeviceFallback } from "../src/ai/detectionFlow";
describe("on-device detection safety", () => {
  it("pins detection to ONLY_ON_DEVICE mode", () => {
    expect(DETECTOR_INFERENCE_MODE).toBe(InferenceMode.ONLY_ON_DEVICE);
  });
  it("continues with regex and reduced protection when the device model is unavailable", async () => {
    const detector = vi.fn(async () => []);
    const result = await detectWithOnDeviceFallback(
      "Contact privacy@example.com",
      async () => "unavailable",
      detector,
    );
    expect(result.reducedProtection).toBe(true);
    expect(result.modelStatus).toBe("unavailable");
    expect(result.spans.map((span) => span.category)).toEqual(["EMAIL"]);
    expect(detector).not.toHaveBeenCalled();
  });
  it("does not call the model while it is downloading", async () => {
    const detector = vi.fn(async () => []);
    const result = await detectWithOnDeviceFallback(
      "Name Ada",
      async () => "downloading",
      detector,
    );
    expect(result.reducedProtection).toBe(true);
    expect(detector).not.toHaveBeenCalled();
  });
  it("falls back to regex when an on-device-only request fails", async () => {
    const detector = vi.fn(async () => {
      throw new Error("device unavailable");
    });
    const result = await detectWithOnDeviceFallback(
      "Contact privacy@example.com",
      async () => "available",
      detector,
    );
    expect(result.spans.map((span) => span.category)).toEqual(["EMAIL"]);
    expect(result.reducedProtection).toBe(true);
    expect(result.modelStatus).toBe("unavailable");
  });
});
