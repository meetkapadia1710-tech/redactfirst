import { getGenerativeModel, InferenceMode, Schema } from "firebase/ai";
import { ai } from "../config/firebase";
import { detectorPrompt, DETECTOR_SYSTEM } from "./prompts";
import { mergeSpans } from "../detect/merge";
import type { Category, Span } from "../state/types";

const ALLOWED = new Set<Category>(["NAME", "ADDRESS", "ORG", "OTHER"]);
const CHUNK_SIZE = 3000;
const OVERLAP = 200;
export const DETECTOR_INFERENCE_MODE = InferenceMode.ONLY_ON_DEVICE;
export function chunkText(text: string, size = CHUNK_SIZE, overlap = OVERLAP): string[] {
  if (!text) return [];
  const result: string[] = [];
  for (let start = 0; start < text.length; start += size - overlap)
    result.push(text.slice(start, start + size));
  return result;
}
function parseItems(text: string): Array<{ text: string; category: Category }> {
  try {
    const parsed: unknown = JSON.parse(text);
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !("items" in parsed) ||
      !Array.isArray(parsed.items)
    )
      return [];
    return parsed.items.flatMap((item: unknown) => {
      if (!item || typeof item !== "object" || !("text" in item) || !("category" in item))
        return [];
      const value = item as { text: unknown; category: unknown };
      return typeof value.text === "string" &&
        value.text.length > 0 &&
        typeof value.category === "string" &&
        ALLOWED.has(value.category as Category)
        ? [{ text: value.text, category: value.category as Category }]
        : [];
    });
  } catch {
    return [];
  }
}
export async function detectOnDeviceOnly(original: string): Promise<Span[]> {
  if (!ai) throw new Error("Firebase is not configured.");
  const model = getGenerativeModel(ai, {
    mode: DETECTOR_INFERENCE_MODE,
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: Schema.object({
        properties: {
          items: Schema.array({
            items: Schema.object({
              properties: {
                text: Schema.string(),
                category: Schema.enumString({ enum: ["NAME", "ADDRESS", "ORG", "OTHER"] }),
              },
            }),
          }),
        },
      }),
    },
    onDeviceParams: {
      createOptions: {
        initialPrompts: [{ role: "system", content: [{ type: "text", value: DETECTOR_SYSTEM }] }],
      },
    },
  });
  await model.initializeDeviceModel();
  const spans: Span[] = [];
  const seen = new Set<string>();
  let chunkOffset = 0;
  for (const chunk of chunkText(original)) {
    const response = await model.generateContent(detectorPrompt(chunk));
    for (const item of parseItems(response.response.text())) {
      let from = 0;
      while (true) {
        const index = original.indexOf(item.text, from);
        if (index < 0) break;
        const key = `${item.category}:${index}:${index + item.text.length}`;
        if (!seen.has(key)) {
          seen.add(key);
          spans.push({
            id: `model-${item.category}-${index}`,
            start: index,
            end: index + item.text.length,
            category: item.category,
            source: "on-device-model",
            enabled: item.category !== "ORG",
          });
        }
        from = index + Math.max(1, item.text.length);
      }
    }
    chunkOffset += chunk.length - OVERLAP;
  }
  void chunkOffset;
  return mergeSpans(spans);
}
