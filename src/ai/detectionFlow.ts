import { detectRegex } from "../detect/regexDetector";
import type { Span } from "../state/types";
import type { ModelStatus } from "./availability";

export interface DetectionOutput {
  spans: Span[];
  reducedProtection: boolean;
  modelStatus: ModelStatus;
}
export async function detectWithOnDeviceFallback(
  original: string,
  initialize: () => Promise<ModelStatus>,
  detectOnDevice: (text: string) => Promise<Span[]>,
): Promise<DetectionOutput> {
  const regexSpans = detectRegex(original);
  let modelStatus = await initialize();
  if (modelStatus !== "available")
    return { spans: regexSpans, reducedProtection: true, modelStatus };
  try {
    return {
      spans: [...regexSpans, ...(await detectOnDevice(original))],
      reducedProtection: false,
      modelStatus,
    };
  } catch {
    modelStatus = "unavailable";
    return { spans: regexSpans, reducedProtection: true, modelStatus };
  }
}
