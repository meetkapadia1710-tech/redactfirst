import type { RedactionResult, SessionState, Span, TaskResult } from "./types";

const approvedBrand: unique symbol = Symbol("approved-payload");
export type ApprovedPayload = string & { readonly [approvedBrand]: true };
export const initialSession: SessionState = {
  original: "",
  spans: [],
  reducedProtection: false,
  modelStatus: "unknown",
  approvedPayloadHash: null,
  result: null,
  detectionFinished: false,
};
export type SessionAction =
  | { type: "SET_TEXT"; text: string }
  | { type: "SET_SPANS"; spans: Span[]; reducedProtection: boolean; detectionFinished?: boolean }
  | { type: "TOGGLE_SPAN"; id: string }
  | { type: "ADD_MANUAL_SPAN"; span: Span }
  | { type: "SET_MODEL_STATUS"; status: SessionState["modelStatus"] }
  | { type: "SET_DETECTION_FINISHED"; finished: boolean }
  | { type: "APPROVE"; hash: string }
  | { type: "REVOKE" }
  | { type: "SET_RESULT"; result: TaskResult | null }
  | { type: "RESET" };

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case "SET_TEXT":
      return { ...initialSession, original: action.text, modelStatus: state.modelStatus };
    case "SET_SPANS":
      return {
        ...state,
        spans: action.spans,
        reducedProtection: action.reducedProtection,
        approvedPayloadHash: null,
        result: null,
        detectionFinished: action.detectionFinished ?? true,
      };
    case "TOGGLE_SPAN":
      return {
        ...state,
        spans: state.spans.map((s) => (s.id === action.id ? { ...s, enabled: !s.enabled } : s)),
        approvedPayloadHash: null,
        result: null,
      };
    case "ADD_MANUAL_SPAN":
      return {
        ...state,
        spans: [...state.spans, action.span],
        approvedPayloadHash: null,
        result: null,
      };
    case "SET_MODEL_STATUS":
      return { ...state, modelStatus: action.status };
    case "SET_DETECTION_FINISHED":
      return {
        ...state,
        detectionFinished: action.finished,
        approvedPayloadHash: action.finished ? state.approvedPayloadHash : null,
      };
    case "APPROVE":
      return { ...state, approvedPayloadHash: action.hash };
    case "REVOKE":
      return { ...state, approvedPayloadHash: null };
    case "SET_RESULT":
      return { ...state, result: action.result };
    case "RESET":
      return initialSession;
  }
}

export async function hashPayload(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
export async function approvePayload(
  text: string,
): Promise<{ hash: string; payload: ApprovedPayload }> {
  return { hash: await hashPayload(text), payload: text as ApprovedPayload };
}
export async function canSend(
  state: SessionState,
  redaction: RedactionResult,
  detectionFinished: boolean,
): Promise<boolean> {
  if (!state.approvedPayloadHash || !detectionFinished) return false;
  return (await hashPayload(redaction.redactedText)) === state.approvedPayloadHash;
}
