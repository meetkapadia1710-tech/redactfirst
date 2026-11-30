import { describe, expect, it } from "vitest";
import { detectRegex } from "../src/detect/regexDetector";
describe("regex detector", () => {
  it("finds email, Indian phone, PAN, URL, DOB, and address cues", () => {
    const text =
      "Email a.person@example.com\nPhone +91 98765 43210\nPAN ABCDE1234F\nLinkedIn linkedin.com/in/apatel\nDOB: 12/05/2002\nAddress: 18 Lotus Road, Pune";
    const got = detectRegex(text);
    expect(got.map((s) => s.category)).toEqual(
      expect.arrayContaining(["EMAIL", "PHONE", "ID_NUMBER", "URL", "DOB", "ADDRESS"]),
    );
  });
  it("finds Aadhaar-like IDs, Luhn-valid cards, generic URLs, and contextual postal codes", () => {
    const got = detectRegex(
      "Aadhaar 1234 5678 9012\nCard 4111 1111 1111 1111\nSite https://portfolio.example.com\nAddress: 18 Lotus Road, Pune 411001",
    );
    expect(got.map((s) => s.category)).toEqual(
      expect.arrayContaining(["ID_NUMBER", "CARD", "URL", "POSTAL", "ADDRESS"]),
    );
  });
  it("does not flag common technical numbers, years, percentages, or section words", () => {
    const got = detectRegex("Experience 2024 · Node 3.10.12 · 89.8% · Skills TypeScript");
    expect(got).toHaveLength(0);
  });
  it("does not treat uncontextualized 5 or 6 digit numbers as postal codes", () => {
    expect(detectRegex("Build 2024 and release 123456")).toHaveLength(0);
  });
});
