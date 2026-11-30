import type { Span } from "../state/types";

const SPECIFICITY = [
  "CARD",
  "ID_NUMBER",
  "EMAIL",
  "PHONE",
  "DOB",
  "POSTAL",
  "URL",
  "ADDRESS",
  "NAME",
  "ORG",
  "OTHER",
];
export function mergeSpans(input: Span[]): Span[] {
  const sorted = [...input]
    .filter((s) => s.start >= 0 && s.end > s.start)
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Span[] = [];
  for (const next of sorted) {
    const prev = out.at(-1);
    if (!prev || next.start >= prev.end) {
      out.push(next);
      continue;
    }
    const nextLength = next.end - next.start;
    const prevLength = prev.end - prev.start;
    if (
      nextLength > prevLength ||
      (nextLength === prevLength &&
        SPECIFICITY.indexOf(next.category) < SPECIFICITY.indexOf(prev.category))
    )
      out[out.length - 1] = next;
  }
  return out;
}
