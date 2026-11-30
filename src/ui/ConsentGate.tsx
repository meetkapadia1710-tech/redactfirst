import type { Route } from "../state/types";
import { useState } from "react";
import { Button, Icon } from "./m3";
export function ConsentGate({
  checked,
  setChecked,
  onApprove,
  disabled,
  count,
  firstRoute,
}: {
  checked: boolean;
  setChecked: (checked: boolean) => void;
  onApprove: () => void;
  disabled: boolean;
  count: number;
  firstRoute: Route;
}) {
  const [approving, setApproving] = useState(false);
  const approve = () => {
    setApproving(true);
    window.setTimeout(() => setApproving(false), 420);
    onApprove();
  };
  return (
    <section
      className={`consent panel ${checked ? "is-checked" : ""} ${disabled ? "is-blocked" : ""} ${approving ? "is-approved" : ""}`}
    >
      <p className="eyebrow">Step 3 · Approve</p>
      <h2>
        <Icon name="shield" /> Approve this exact payload
      </h2>
      <p>
        <b>{count} items redacted.</b> First attempt:{" "}
        {firstRoute === "on-device" ? "on-device" : "cloud"}
        {firstRoute === "cloud"
          ? " because this resume exceeds the on-device size setting."
          : "; Firebase may route to cloud if the model cannot serve the request."}
      </p>
      <label className="consent-check">
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />I
        reviewed the text on the right. This is exactly what will be sent.
      </label>
      <Button
        size="xl"
        className="approve-button"
        disabled={disabled || !checked}
        onClick={approve}
      >
        Approve and get feedback <Icon name="right" />
      </Button>
      <p className="helper consent-reason" aria-live="polite">
        {disabled
          ? "Detection, Firebase setup, or approval is not ready yet."
          : checked
            ? "Your approval applies to this exact preview."
            : "Tick the checkbox to continue."}
      </p>
      <p className="helper">Editing the text or changing any redaction clears this approval.</p>
    </section>
  );
}
