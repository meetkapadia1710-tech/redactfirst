export const PATTERNS = {
  email: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  phone: /(?<!\w)(?:\+?\d{1,3}[ .-]?)?(?:\(?\d{2,5}\)?[ .-]?)?(?:\d[ .-]?){7,12}\d(?!\w)/g,
  aadhaar: /\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g,
  pan: /\b[A-Z]{5}\d{4}[A-Z]\b/gi,
  card: /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g,
  url: /\b(?:https?:\/\/[^\s,;]+|(?:www\.)?(?:linkedin\.com\/in\/[^\s,;]+|github\.com\/[^\s,;]+)|(?:www\.)?(?:[A-Z0-9-]+\.)+(?:com|net|org|io|in|me|dev)(?:\/[^\s,;]*)?)/gi,
  dob: /\b(?:\d{1,2}[/-]\d{1,2}[/-](?:19|20)\d{2}|(?:19|20)\d{2}[/-]\d{1,2}[/-]\d{1,2}|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+(?:19|20)\d{2})\b/gi,
  postal: /\b(?:[1-9]\d{5}|\d{5})(?!\d)/g,
} as const;

export const ADDRESS_HINT =
  /\b(?:street|st\.?|road|rd\.?|nagar|colony|apartment|apt\.?|floor|lane|avenue|ave\.?|sector|block|flat|house|residence|pincode|postal code|zip)\b/i;
export const DOB_HINT = /\b(?:dob|born|date of birth)\b/i;
export const POSTAL_HINT = /\b(?:address|postal|pin(?:code)?|zip)\b/i;
