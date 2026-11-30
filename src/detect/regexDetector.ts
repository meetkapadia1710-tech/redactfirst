import { ADDRESS_HINT, DOB_HINT, PATTERNS, POSTAL_HINT } from "./patterns";
import { mergeSpans } from "./merge";
import { passesLuhn } from "./luhn";
import type { Category, Span } from "../state/types";

function makeSpan(start: number, end: number, category: Category, index: number): Span {
  return {
    id: `regex-${category}-${start}-${end}-${index}`,
    start,
    end,
    category,
    source: "regex",
    enabled: true,
  };
}
export function detectRegex(text: string): Span[] {
  const found: Span[] = [];
  const addMatches = (
    re: RegExp,
    category: Category,
    filter: (match: string, start: number) => boolean = () => true,
  ) => {
    re.lastIndex = 0;
    let match: RegExpExecArray | null;
    let i = 0;
    while ((match = re.exec(text))) {
      if (filter(match[0], match.index))
        found.push(makeSpan(match.index, match.index + match[0].length, category, i++));
      if (!match[0].length) re.lastIndex += 1;
    }
  };
  addMatches(PATTERNS.email, "EMAIL");
  addMatches(PATTERNS.phone, "PHONE", (m) => {
    const digits = m.replace(/\D/g, "");
    return digits.length >= 10 && digits.length <= 13 && !/^(?:19|20)\d{2}$/.test(digits);
  });
  addMatches(PATTERNS.aadhaar, "ID_NUMBER");
  addMatches(PATTERNS.pan, "ID_NUMBER");
  addMatches(PATTERNS.card, "CARD", (m) => passesLuhn(m));
  addMatches(PATTERNS.url, "URL");
  addMatches(PATTERNS.dob, "DOB", (_m, start) =>
    DOB_HINT.test(text.slice(Math.max(0, start - 32), start)),
  );
  addMatches(PATTERNS.postal, "POSTAL", (_m, start) => {
    const lineStart = text.lastIndexOf("\n", start) + 1;
    const lineEnd = text.indexOf("\n", start);
    const line = text.slice(lineStart, lineEnd < 0 ? text.length : lineEnd);
    return POSTAL_HINT.test(line);
  });
  let offset = 0;
  for (const line of text.split(/\n/)) {
    if (ADDRESS_HINT.test(line) && /\d/.test(line)) {
      const postalStart = line.search(/\b(?:[1-9]\d{5}|\d{5})\b/);
      const addressPart = (postalStart >= 0 ? line.slice(0, postalStart) : line).trimEnd();
      const start = offset + line.indexOf(addressPart);
      const end = start + addressPart.length;
      if (end > start) found.push(makeSpan(start, end, "ADDRESS", found.length));
    }
    offset += line.length + 1;
  }
  return mergeSpans(found);
}
