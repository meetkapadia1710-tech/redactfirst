import { describe, expect, it } from "vitest";
import { canSend, hashPayload, initialSession, sessionReducer } from "../src/state/session";
import { redact } from "../src/redact/redact";
describe("session approval", () => {
  it("starts blocked and allows only the exact approved payload", async () => {
    const redaction = redact("hi", []);
    const hash = await hashPayload("hi");
    expect(await canSend(initialSession, redaction, false)).toBe(false);
    expect(await canSend({ ...initialSession, approvedPayloadHash: hash }, redaction, true)).toBe(
      true,
    );
    expect(
      await canSend({ ...initialSession, approvedPayloadHash: hash }, redact("changed", []), true),
    ).toBe(false);
  });
  it("revokes approval after every text, span, or toggle mutation", () => {
    const oneSpan = {
      id: "a",
      start: 0,
      end: 1,
      category: "NAME" as const,
      source: "manual" as const,
      enabled: true,
    };
    const approved = {
      ...initialSession,
      approvedPayloadHash: "hash",
      original: "x",
      spans: [oneSpan],
    };
    expect(
      sessionReducer(approved, { type: "SET_TEXT", text: "new" }).approvedPayloadHash,
    ).toBeNull();
    expect(
      sessionReducer(approved, { type: "TOGGLE_SPAN", id: "a" }).approvedPayloadHash,
    ).toBeNull();
    expect(
      sessionReducer(approved, { type: "ADD_MANUAL_SPAN", span: oneSpan }).approvedPayloadHash,
    ).toBeNull();
    expect(
      sessionReducer(approved, { type: "SET_SPANS", spans: [], reducedProtection: false })
        .approvedPayloadHash,
    ).toBeNull();
  });
});
