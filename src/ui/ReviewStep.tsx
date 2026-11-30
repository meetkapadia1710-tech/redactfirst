import { useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { Span, RedactionResult } from "../state/types";

const COLORS: Record<string, string> = {
  NAME: "#f4ca80",
  EMAIL: "#9ac9fb",
  PHONE: "#b9e2ba",
  ADDRESS: "#e7b8df",
  URL: "#a9ddd7",
  ID_NUMBER: "#f3aaa0",
  CARD: "#efaaa7",
  DOB: "#c7b7f3",
  POSTAL: "#a9c5ef",
  ORG: "#d8d4a5",
  OTHER: "#c8d1da",
};
function highlighted(
  original: string,
  spans: Span[],
  toggle: (id: string) => void,
  disabled: boolean,
): ReactNode[] {
  const sorted = [...spans].sort((a, b) => a.start - b.start);
  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const span of sorted) {
    if (span.start < cursor || span.end > original.length) continue;
    nodes.push(original.slice(cursor, span.start));
    const activate = () => {
      if (!disabled) toggle(span.id);
    };
    const keyActivate = (event: KeyboardEvent<HTMLElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate();
      }
    };
    const value = original.slice(span.start, span.end);
    nodes.push(
      <mark
        key={span.id}
        className={`highlight ${span.enabled ? "active" : "disabled"}`}
        style={{ "--mark": COLORS[span.category] } as CSSProperties}
        title={`${span.category} · ${span.source}. Press Enter or Space to toggle.`}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-pressed={span.enabled}
        aria-label={`${span.category}: ${value}; ${span.enabled ? "redacted" : "included"}`}
        onKeyDown={keyActivate}
        onClick={activate}
      >
        {value}
      </mark>,
    );
    cursor = span.end;
  }
  nodes.push(original.slice(cursor));
  return nodes;
}

export function ReviewStep({
  original,
  spans,
  redaction,
  onToggle,
  disabled = false,
}: {
  original: string;
  spans: Span[];
  redaction: RedactionResult;
  onToggle: (id: string) => void;
  disabled?: boolean;
}) {
  const originalRef = useRef<HTMLPreElement>(null);
  const payloadRef = useRef<HTMLPreElement>(null);
  const syncLeft = () => {
    if (originalRef.current && payloadRef.current)
      payloadRef.current.scrollTop = originalRef.current.scrollTop;
  };
  const syncRight = () => {
    if (originalRef.current && payloadRef.current)
      originalRef.current.scrollTop = payloadRef.current.scrollTop;
  };
  const count = Object.values(redaction.counts).reduce((sum, value) => sum + (value ?? 0), 0);
  return (
    <section className="review">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Step 2 · Review</p>
          <h2>Choose what can leave this device</h2>
        </div>
        <span className="count-pill">{count} items redacted</span>
      </div>
      <div className="review-grid">
        <article className="preview-panel">
          <h3>Original · activate a highlight to include or exclude</h3>
          <pre ref={originalRef} onScroll={syncLeft} className="preview-text">
            {highlighted(original, spans, onToggle, disabled)}
          </pre>
        </article>
        <article className="preview-panel">
          <h3>Exact payload for review</h3>
          <pre ref={payloadRef} onScroll={syncRight} className="preview-text payload">
            {redaction.redactedText}
          </pre>
        </article>
      </div>
      <div className="legend" aria-label="Redaction categories">
        {Object.entries(COLORS)
          .filter(([key]) => spans.some((s) => s.category === key))
          .map(([key, color]) => (
            <span key={key}>
              <i style={{ "--mark": color } as CSSProperties} />
              {key} <b>{spans.filter((s) => s.category === key && s.enabled).length}</b>
            </span>
          ))}
      </div>
      <div className="span-list" aria-label="Detected details">
        {spans.map((span) => (
          <label key={span.id} className="span-toggle">
            <input
              type="checkbox"
              disabled={disabled}
              checked={span.enabled}
              onChange={() => onToggle(span.id)}
            />
            <span>
              <b>{span.category}</b> ·{" "}
              {span.source === "on-device-model"
                ? "on-device model"
                : span.source === "regex"
                  ? "pattern check"
                  : "manual"}
            </span>
            <code>{original.slice(span.start, span.end)}</code>
          </label>
        ))}
      </div>
      <p className="helper">
        Organization names are optional and start excluded. Review each highlighted item, including
        anything the detector may have missed.
      </p>
    </section>
  );
}
