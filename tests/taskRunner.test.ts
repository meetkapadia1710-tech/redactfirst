import { describe, expect, it } from "vitest";
import { routeFromInferenceSource, TaskError } from "../src/ai/taskRunner";
import { resolveTaskPromptVersion, taskPrompt } from "../src/ai/prompts";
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
describe("versioned task prompts", () => {
  it("uses the configured prompt version and safely falls back for unknown versions", () => {
    expect(resolveTaskPromptVersion("v1")).toBe("v1");
    expect(resolveTaskPromptVersion("future-version")).toBe("v1");
    expect(taskPrompt("[NAME_1]", "future-version")).toContain("[NAME_1]");
  });
});
