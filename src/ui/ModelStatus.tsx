import type { ModelStatus as Status } from "../ai/availability";
import { Chip, Icon } from "./m3";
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
    <Chip className={`model-status status-${status}`} aria-live="polite">
      <Icon name={status === "unavailable" ? "warning" : "device"} /> On-device model: {label}
    </Chip>
  );
}
