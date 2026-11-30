import { getGenerativeModel, InferenceMode } from "firebase/ai";
import { ai } from "../config/firebase";
import { readRuntimeConfig } from "../config/remoteConfig";
import { appCheck, remoteConfig } from "../config/firebase";
import { TASK_SYSTEM, taskPrompt, TASK_PROMPT_VERSION, resolveTaskPromptVersion } from "./prompts";
import type { ApprovedPayload } from "../state/session";
import type { Route, TaskResult } from "../state/types";

export class TaskError extends Error {
  constructor(
    readonly code:
      | "NOT_CONFIGURED"
      | "ROUTE_UNKNOWN"
      | "REQUEST_FAILED"
      | "APP_CHECK_FAILED"
      | "AI_LOGIC_NOT_ENABLED"
      | "NETWORK_OFFLINE"
      | "ANONYMOUS_AUTH_DISABLED",
    message: string,
  ) {
    super(message);
    this.name = "TaskError";
  }
}
function requestFailure(error: unknown): TaskError {
  const code =
    error && typeof error === "object" && "code" in error && typeof error.code === "string"
      ? error.code.toLowerCase()
      : "";
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  const detail = `${code} ${message}`;
  if (/app.?check|attest|recaptcha|403/.test(detail))
    return new TaskError(
      "APP_CHECK_FAILED",
      "App Check failed. Register the debug token in Firebase Console > App Check > Apps > Manage debug tokens, then hard-reload.",
    );
  if (/service_disabled|not enabled|disabled|has not been used|generativelanguage/.test(detail))
    return new TaskError("AI_LOGIC_NOT_ENABLED", "Enable Firebase AI Logic in Firebase Console.");
  if (/auth\/operation-not-allowed|admin-restricted-operation|anonymous.*disabled/.test(detail))
    return new TaskError(
      "ANONYMOUS_AUTH_DISABLED",
      "Enable Anonymous sign-in in Firebase Console.",
    );
  if (
    !navigator.onLine ||
    /network-request-failed|networkerror|failed to fetch|fetch failed|offline/.test(detail)
  )
    return new TaskError("NETWORK_OFFLINE", "You appear to be offline.");
  return new TaskError(
    "REQUEST_FAILED",
    "Feedback could not be generated. Check App Check setup, enable AI Logic in Firebase Console, or check your connection, then try again.",
  );
}
export function routeFromInferenceSource(source?: string): Route {
  if (source === "on_device") return "on-device";
  if (source === "in_cloud") return "cloud";
  throw new TaskError(
    "ROUTE_UNKNOWN",
    "Firebase did not report where this request ran, so the result was not accepted.",
  );
}
async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer = 0;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => reject(new Error("timeout")), timeoutMs);
      }),
    ]);
  } finally {
    window.clearTimeout(timer);
  }
}
export async function runApprovedTask(payload: ApprovedPayload): Promise<TaskResult> {
  if (!ai || !appCheck)
    throw new TaskError(
      "NOT_CONFIGURED",
      "Connect Firebase and App Check before requesting AI feedback.",
    );
  const config = readRuntimeConfig(remoteConfig);
  const promptVersion = resolveTaskPromptVersion(config.taskPromptVersion);
  const long = payload.length > config.maxOnDeviceChars;
  const model = getGenerativeModel(ai, {
    mode: long ? InferenceMode.PREFER_IN_CLOUD : InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: { model: "gemini-3.5-flash-lite" },
    onDeviceParams: {
      createOptions: {
        initialPrompts: [{ role: "system", content: [{ type: "text", value: TASK_SYSTEM }] }],
      },
    },
  });
  void model.initializeDeviceModel().catch(() => undefined);
  let result;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      result = await withTimeout(model.generateContent(taskPrompt(payload, promptVersion)), 45000);
      break;
    } catch (error) {
      if (attempt === 1) throw requestFailure(error);
      await new Promise((resolve) => setTimeout(resolve, 350));
      void error;
    }
  }
  if (!result) throw new TaskError("REQUEST_FAILED", "Feedback could not be generated.");
  const route = routeFromInferenceSource(result.response.inferenceSource);
  return { text: result.response.text(), route, promptVersion };
}
export { TASK_PROMPT_VERSION, resolveTaskPromptVersion };
