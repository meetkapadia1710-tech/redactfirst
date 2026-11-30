import type { RedactionResult, Span } from "../state/types";
import { tokenFor } from "./tokens";

const TOKEN_COLLISION =
  /\[(?:NAME|EMAIL|PHONE|ADDRESS|URL|ID_NUMBER|CARD|DOB|POSTAL|ORG|OTHER)_\d+\]/i;
export function redact(original: string, spans: Span[]): RedactionResult {
  if (TOKEN_COLLISION.test(original))
    throw new Error(
      "Original text contains a reserved redaction token. Remove it before continuing.",
    );
  const enabled = [...spans]
    .filter((s) => s.enabled)
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const map: Record<string, string> = {};
  const counts: RedactionResult["counts"] = {};
  const tokenByValue = new Map<string, string>();
  let cursor = 0;
  let redactedText = "";
  for (const span of enabled) {
    if (
      span.start < cursor ||
      span.start < 0 ||
      span.end > original.length ||
      span.end <= span.start
    )
      continue;
    const value = original.slice(span.start, span.end);
    let token = tokenByValue.get(value);
    if (!token) {
      const index = (counts[span.category] ?? 0) + 1;
      counts[span.category] = index;
      token = tokenFor(span.category, index);
      tokenByValue.set(value, token);
      map[token] = value;
    }
    redactedText += original.slice(cursor, span.start) + token;
    cursor = span.end;
  }
  redactedText += original.slice(cursor);
  return { redactedText, map, counts };
}
