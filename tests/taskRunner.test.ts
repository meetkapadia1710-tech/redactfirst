import { describe, expect, it } from "vitest";
import { routeFromInferenceSource, TaskError } from "../src/ai/taskRunner";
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
