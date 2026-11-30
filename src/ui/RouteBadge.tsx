import type { Route } from "../state/types";
import { Chip, Icon } from "./m3";
export function RouteBadge({ route }: { route: Route }) {
  const label = route === "on-device" ? "Ran on-device" : "Ran in cloud";
  const detail =
    route === "on-device"
      ? "Firebase reports that this request ran with Chrome's on-device model."
      : "Firebase reports that this request ran using the cloud-hosted model.";
  return (
    <Chip className={`route-badge route-${route}`} title={detail} role="status" aria-live="polite">
      <Icon name={route === "on-device" ? "device" : "cloud"} />
      {label}
    </Chip>
  );
}
