import { TOKEN_LIKE_PATTERN } from "./tokens";
export interface RestoreResult {
  text: string;
  missingTokens: string[];
  alteredTokens: string[];
}
export function restore(responseText: string, map: Record<string, string>): RestoreResult {
  const present = new Set<string>();
  const alteredTokens: string[] = [];
  const recognized = new Set(Object.keys(map));
  const text = responseText.replace(TOKEN_LIKE_PATTERN, (token) => {
    if (recognized.has(token)) {
      present.add(token);
      return map[token] ?? token;
    }
    if (!alteredTokens.includes(token)) alteredTokens.push(token);
    return token;
  });
  const missingTokens = [...recognized].filter((token) => !present.has(token));
  return { text, missingTokens, alteredTokens };
}
