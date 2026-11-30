import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../config/firebase";
import { APP_VERSION } from "../config/constants";
import type { Category, Route } from "../state/types";
import { TASK_PROMPT_VERSION } from "../ai/prompts";

export interface MetadataInput {
  uid: string;
  route: Route;
  counts: Partial<Record<Category, number>>;
  reducedProtection: boolean;
  appVersion?: string;
  promptVersion?: string;
}
export function buildMetadata(input: MetadataInput) {
  return {
    uid: input.uid,
    route: input.route,
    counts: input.counts,
    reducedProtection: input.reducedProtection,
    appVersion: input.appVersion ?? APP_VERSION,
    promptVersion: input.promptVersion ?? TASK_PROMPT_VERSION,
  };
}
export async function logCompletedRun(input: MetadataInput): Promise<void> {
  if (!db) return;
  await addDoc(collection(db, "runMetadata"), {
    ...buildMetadata(input),
    createdAt: serverTimestamp(),
  });
}
