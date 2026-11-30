import { getValue, type RemoteConfig } from "firebase/remote-config";
export interface RuntimeConfig {
  maxOnDeviceChars: number;
  taskPromptVersion: string;
  minRegexOnlyWarning: boolean;
}
export const REMOTE_DEFAULTS: RuntimeConfig = {
  maxOnDeviceChars: 6000,
  taskPromptVersion: "v1",
  minRegexOnlyWarning: true,
};
export function readRuntimeConfig(remoteConfig?: RemoteConfig | null): RuntimeConfig {
  if (!remoteConfig) return REMOTE_DEFAULTS;
  const read = (key: string) => getValue(remoteConfig, key);
  const max = Number(read("max_ondevice_chars").asString());
  const version = read("task_prompt_version").asString();
  const warn = read("min_regex_only_warning").asString();
  return {
    maxOnDeviceChars: Number.isFinite(max) && max > 0 ? max : REMOTE_DEFAULTS.maxOnDeviceChars,
    taskPromptVersion: version || REMOTE_DEFAULTS.taskPromptVersion,
    minRegexOnlyWarning: warn === "false" ? false : true,
  };
}
