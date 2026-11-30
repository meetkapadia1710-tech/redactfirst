import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InferenceMode } from "firebase/ai";
import { approvePayload } from "../src/state/session";
import { routeFromInferenceSource, TaskError } from "../src/ai/taskRunner";
import { resolveTaskPromptVersion, taskPrompt } from "../src/ai/prompts";

const sdk = vi.hoisted(() => ({
  getGenerativeModel: vi.fn(),
  initializeDeviceModel: vi.fn(),
  generateContent: vi.fn(),
  inferenceSource: "on_device" as string,
  responseText: "Feedback ready",
}));
vi.mock("firebase/ai", () => ({
  getGenerativeModel: sdk.getGenerativeModel,
  InferenceMode: {
    ONLY_ON_DEVICE: "only-on-device",
    PREFER_ON_DEVICE: "prefer-on-device",
    PREFER_IN_CLOUD: "prefer-in-cloud",
    ONLY_IN_CLOUD: "only-in-cloud",
  },
}));
vi.mock("../src/config/firebase", () => ({ ai: {}, appCheck: {}, remoteConfig: null }));

beforeEach(() => {
  vi.clearAllMocks();
  sdk.inferenceSource = "on_device";
  sdk.responseText = "Feedback ready";
  sdk.initializeDeviceModel.mockResolvedValue(undefined);
  sdk.generateContent.mockImplementation(async () => ({
    response: {
      inferenceSource: sdk.inferenceSource,
      text: () => sdk.responseText,
    },
  }));
  sdk.getGenerativeModel.mockReturnValue({
    initializeDeviceModel: sdk.initializeDeviceModel,
    generateContent: sdk.generateContent,
  });
  vi.stubGlobal("window", {
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
  });
});
afterEach(() => vi.unstubAllGlobals());
describe("reported inference route", () => {
  it("maps the installed SDK route values without guessing", () => {
    expect(routeFromInferenceSource("on_device")).toBe("on-device");
    expect(routeFromInferenceSource("in_cloud")).toBe("cloud");
  });
  it("rejects missing or unfamiliar inference source values", () => {
    expect(() => routeFromInferenceSource(undefined)).toThrow(TaskError);
    expect(() => routeFromInferenceSource("ON_DEVICE")).toThrow(TaskError);
  });
});

describe("hybrid task mode selection", () => {
  it("uses prefer-on-device for a short approved payload", async () => {
    const approved = await approvePayload("Short redacted resume");
    const result = await (await import("../src/ai/taskRunner")).runApprovedTask(approved.payload);
    expect(sdk.getGenerativeModel.mock.calls[0]?.[1]?.mode).toBe(InferenceMode.PREFER_ON_DEVICE);
    expect(result.route).toBe("on-device");
  });

  it("uses prefer-cloud over the default max_ondevice_chars and trusts the SDK route", async () => {
    sdk.inferenceSource = "in_cloud";
    const approved = await approvePayload("x".repeat(6001));
    const result = await (await import("../src/ai/taskRunner")).runApprovedTask(approved.payload);
    expect(sdk.getGenerativeModel.mock.calls[0]?.[1]?.mode).toBe(InferenceMode.PREFER_IN_CLOUD);
    expect(result.route).toBe("cloud");
  });
});
describe("versioned task prompts", () => {
  it("uses the configured prompt version and safely falls back for unknown versions", () => {
    expect(resolveTaskPromptVersion("v1")).toBe("v1");
    expect(resolveTaskPromptVersion("future-version")).toBe("v1");
    expect(taskPrompt("[NAME_1]", "future-version")).toContain("[NAME_1]");
  });
});
