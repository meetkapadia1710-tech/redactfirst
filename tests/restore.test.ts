import { describe, expect, it } from "vitest";
import { restore } from "../src/redact/restore";
describe("restore", () => {
  it("restores only exact tokens and reports missing and altered tokens", () => {
    const result = restore("Hi [NAME_1], [Name_2] and [EMAIL 1] [PHONE_8]", {
      "[NAME_1]": "Ada",
      "[EMAIL_1]": "ada@example.com",
    });
    expect(result.text).toBe("Hi Ada, [Name_2] and [EMAIL 1] [PHONE_8]");
    expect(result.missingTokens).toEqual(["[EMAIL_1]"]);
    expect(result.alteredTokens).toEqual(["[Name_2]", "[EMAIL 1]", "[PHONE_8]"]);
  });
  it("does not guess a token that is not present", () =>
    expect(restore("No placeholder", { "[NAME_1]": "Ada" }).missingTokens).toEqual(["[NAME_1]"]));
});
