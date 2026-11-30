export type Category =
  | "NAME"
  | "EMAIL"
  | "PHONE"
  | "ADDRESS"
  | "URL"
  | "ID_NUMBER"
  | "CARD"
  | "DOB"
  | "POSTAL"
  | "ORG"
  | "OTHER";

export type DetectionSource = "regex" | "on-device-model" | "manual";
export interface Span {
  id: string;
  start: number;
  end: number;
  category: Category;
  source: DetectionSource;
  enabled: boolean;
}
export interface RedactionResult {
  redactedText: string;
  map: Record<string, string>;
  counts: Partial<Record<Category, number>>;
}
export type Route = "on-device" | "cloud";
export interface TaskResult {
  text: string;
  route: Route;
  promptVersion?: string;
}
export interface SessionState {
  original: string;
  spans: Span[];
  reducedProtection: boolean;
  modelStatus: "unknown" | "available" | "downloading" | "unavailable";
  approvedPayloadHash: string | null;
  result: TaskResult | null;
  detectionFinished: boolean;
}
