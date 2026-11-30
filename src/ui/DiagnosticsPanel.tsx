import type { ModelStatus } from "../ai/availability";
import type { Route } from "../state/types";
import "./diagnostics.css";

export interface DiagnosticsState {
  appCheckStatus: "not-checked" | "OK" | "error";
  appCheckErrorCode: string;
  authStatus: "not-checked" | "yes" | "no" | "error";
  authUidPrefix: string;
  authErrorCode: string;
  aiMode: "PREFER_ON_DEVICE" | "PREFER_IN_CLOUD" | null;
  aiRoute: Route | null;
  aiLatencyMs: number | null;
  aiErrorCode: string;
}

export default function DiagnosticsPanel({
  envRows,
  providerType,
  debugMode,
  diagnostics,
  modelStatus,
  progress,
  demoModelOverride,
  checking,
  onCheckServices,
  onForceModelUnavailable,
  onForceModelDownloading,
  onUseRealModel,
}: {
  envRows: Array<{ name: string; status: "set" | "EMPTY" }>;
  providerType: string;
  debugMode: boolean;
  diagnostics: DiagnosticsState;
  modelStatus: ModelStatus;
  progress: number | null;
  demoModelOverride: "none" | "unavailable" | "downloading";
  checking: boolean;
  onCheckServices: () => void;
  onForceModelUnavailable: () => void;
  onForceModelDownloading: () => void;
  onUseRealModel: () => void;
}) {
  const modelLabel =
    modelStatus === "downloading"
      ? `downloading (${Math.round((progress ?? 0) * 100)}%)`
      : modelStatus;
  return (
    <details className="diagnostics-panel">
      <summary>Developer diagnostics</summary>
      <div className="diagnostics-content">
        <h2>Environment</h2>
        <ul>
          {envRows.map((row) => (
            <li key={row.name}>
              <code>{row.name}</code> <strong>{row.status}</strong>
            </li>
          ))}
        </ul>
        <h2>App Check</h2>
        <p>Provider: {providerType}</p>
        <p>Debug mode: {debugMode ? "on" : "off"}</p>
        <p>
          Last token request: {diagnostics.appCheckStatus}
          {diagnostics.appCheckErrorCode && ` (${diagnostics.appCheckErrorCode})`}
        </p>
        <h2>Anonymous Auth</h2>
        <p>
          Signed in anonymously:{" "}
          {diagnostics.authStatus === "yes"
            ? "yes"
            : diagnostics.authStatus === "no"
              ? "no"
              : diagnostics.authStatus}
          {diagnostics.authUidPrefix && ` · UID prefix ${diagnostics.authUidPrefix}`}
          {diagnostics.authErrorCode && ` · ${diagnostics.authErrorCode}`}
        </p>
        <h2>Firebase AI Logic</h2>
        <p>Last call mode: {diagnostics.aiMode ?? "not called"}</p>
        <p>SDK route: {diagnostics.aiRoute ?? "not reported"}</p>
        <p>Latency: {diagnostics.aiLatencyMs === null ? "—" : `${diagnostics.aiLatencyMs} ms`}</p>
        <p>Error code: {diagnostics.aiErrorCode || "—"}</p>
        <h2>On-device model</h2>
        <p>{modelLabel}</p>
        <p>Demo override: {demoModelOverride} (applies on the next detection)</p>
        <div className="diagnostics-actions">
          <button type="button" disabled={checking} onClick={onCheckServices}>
            {checking ? "Checking…" : "Check App Check and Auth"}
          </button>
          <button type="button" onClick={onForceModelUnavailable}>
            Force model unavailable
          </button>
          <button type="button" onClick={onForceModelDownloading}>
            Force model downloading
          </button>
          <button type="button" onClick={onUseRealModel}>
            Use real model
          </button>
        </div>
      </div>
    </details>
  );
}
