import type { Route } from "../state/types";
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
  return (
    <section className="consent panel">
      <p className="eyebrow">Step 3 · Approve</p>
      <h2>Approve this exact payload</h2>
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
      <button className="primary-button" disabled={disabled || !checked} onClick={onApprove}>
        Approve and get feedback
      </button>
      <p className="helper">Editing the text or changing any redaction clears this approval.</p>
    </section>
  );
}
