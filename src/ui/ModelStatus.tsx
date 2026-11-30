import type { ModelStatus as Status } from "../ai/availability";
export function ModelStatus({ status, progress }: { status: Status; progress: number | null }) {
  const label =
    status === "available"
      ? "ready"
      : status === "downloading"
        ? `downloading ${Math.round((progress ?? 0) * 100)}%`
        : status === "unavailable"
          ? "unavailable"
          : "not checked";
  return (
    <span className={`model-status status-${status}`} aria-live="polite">
      On-device model: {label}
    </span>
  );
}
