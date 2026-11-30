import { ai } from "../config/firebase";
import { getGenerativeModel, InferenceMode } from "firebase/ai";

export type ModelStatus = "unknown" | "available" | "downloading" | "unavailable";
export type ProgressListener = (progress: number) => void;
let status: ModelStatus = "unknown";
const listeners = new Set<(status: ModelStatus) => void>();
function setStatus(next: ModelStatus) {
  status = next;
  for (const listener of listeners) listener(status);
}
export function getModelStatus(): ModelStatus {
  return status;
}
export function subscribeModelStatus(listener: (status: ModelStatus) => void): () => void {
  listeners.add(listener);
  listener(status);
  return () => listeners.delete(listener);
}
export async function initializeOnDeviceModel(onProgress?: ProgressListener): Promise<ModelStatus> {
  if (!ai) {
    setStatus("unavailable");
    return status;
  }
  const model = getGenerativeModel(ai, { mode: InferenceMode.ONLY_ON_DEVICE });
  setStatus("downloading");
  try {
    await model.initializeDeviceModel((progress) => onProgress?.(progress));
    setStatus("available");
  } catch {
    setStatus("unavailable");
  }
  return status;
}
