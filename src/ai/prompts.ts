export const DETECTOR_SYSTEM = "You find personal details in a resume. Output JSON only. No prose.";
export const TASK_SYSTEM =
  "You are a concise resume coach. Placeholders like [NAME_1] stand for removed personal details. Keep every placeholder exactly as written, including brackets and case. Do not guess the real values.";
export const TASK_PROMPT_VERSION = "v1";
type TaskPromptVersion = typeof TASK_PROMPT_VERSION;
const taskPrompts: Record<TaskPromptVersion, (text: string) => string> = {
  v1: (text) =>
    `Give: (1) 3 strengths, (2) 3 gaps, (3) rewrite 3 weak bullet points stronger, (4) 3 ATS tips for software roles. Be specific and brief.\n\nRESUME:\n${text}`,
};
export function resolveTaskPromptVersion(version: string): TaskPromptVersion {
  return version === TASK_PROMPT_VERSION ? version : TASK_PROMPT_VERSION;
}
export function detectorPrompt(text: string): string {
  return `List every person name, home address, and any other directly identifying detail in the text below that is not already an email, phone number, URL or ID number. Return JSON: {"items":[{"text":"...","category":"NAME|ADDRESS|ORG|OTHER"}]}\n\nTEXT:\n${text}`;
}
export function taskPrompt(text: string, version = TASK_PROMPT_VERSION): string {
  return taskPrompts[resolveTaskPromptVersion(version)](text);
}
