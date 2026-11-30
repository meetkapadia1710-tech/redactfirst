import { describe, expect, it } from "vitest";
import { passesLuhn } from "../src/detect/luhn";
describe("passesLuhn", () => {
  it("accepts standard valid card test numbers", () =>
    expect(passesLuhn("4111 1111 1111 1111")).toBe(true));
  it("rejects invalid checksums and non-card lengths", () => {
    expect(passesLuhn("4111 1111 1111 1112")).toBe(false);
    expect(passesLuhn("123456789012")).toBe(false);
  });
});
