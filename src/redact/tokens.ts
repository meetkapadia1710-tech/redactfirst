import type { Category } from "../state/types";
export function tokenFor(category: Category, sequence: number): string {
  return `[${category}_${sequence}]`;
}
export const TOKEN_PATTERN =
  /\[(NAME|EMAIL|PHONE|ADDRESS|URL|ID_NUMBER|CARD|DOB|POSTAL|ORG|OTHER)_\d+\]/g;
export const TOKEN_LIKE_PATTERN = /\[[A-Za-z_ ]+\d+\]/g;
