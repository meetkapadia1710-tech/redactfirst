import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { Span, RedactionResult } from "../state/types";
import { Button, ButtonGroup, Chip, Icon } from "./m3";
const categories = [
  "NAME",
  "EMAIL",
  "PHONE",
  "ADDRESS",
  "URL",
  "ID_NUMBER",
  "CARD",
  "DOB",
  "POSTAL",
  "ORG",
  "OTHER",
];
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
        className={`highlight cat-${span.category.toLowerCase()} ${span.enabled ? "active" : "disabled"}`}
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
  const [syncScroll, setSyncScroll] = useState(true);
  const [compactPane, setCompactPane] = useState<"original" | "payload">("payload");
  const syncLeft = () => {
    if (syncScroll && originalRef.current && payloadRef.current)
      payloadRef.current.scrollTop = originalRef.current.scrollTop;
  };
  const syncRight = () => {
    if (syncScroll && originalRef.current && payloadRef.current)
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
      <ButtonGroup className="compact-pane-switch" aria-label="Choose preview pane">
        <Button
          variant={compactPane === "original" ? "tonal" : "outlined"}
          onClick={() => setCompactPane("original")}
        >
          Original
        </Button>
        <Button
          variant={compactPane === "payload" ? "tonal" : "outlined"}
          onClick={() => setCompactPane("payload")}
        >
          Will be sent
        </Button>
      </ButtonGroup>
      <div className="review-grid">
        <article
          className={`preview-panel original-pane ${compactPane === "original" ? "compact-active" : ""}`}
        >
          <h3>Original · activate a highlight to include or exclude</h3>
          <pre ref={originalRef} onScroll={syncLeft} className="preview-text">
            {highlighted(original, spans, onToggle, disabled)}
          </pre>
        </article>
        <article className="preview-panel">
          <h3>
            <Icon name="lock" /> Will be sent · exact approved payload
          </h3>
          <pre ref={payloadRef} onScroll={syncRight} className="preview-text payload">
            {redaction.redactedText.split(/(\[[A-Z_]+_\d+\])/g).map((part, index) =>
              /^\[[A-Z_]+_\d+\]$/.test(part) ? (
                <span className="token-chip" key={`${part}-${index}`}>
                  {part}
                </span>
              ) : (
                part
              ),
            )}
          </pre>
        </article>
      </div>
      <div className="legend" aria-label="Redaction categories">
        {categories
          .filter((key) => spans.some((s) => s.category === key))
          .map((key) => (
            <Chip key={key} className={`category-chip cat-${key.toLowerCase()}`}>
              <i aria-hidden="true">⌁</i>
              {key} <b>{spans.filter((s) => s.category === key && s.enabled).length}</b>
            </Chip>
          ))}
      </div>
      <Button
        variant="text"
        className="sync-toggle"
        aria-pressed={syncScroll}
        onClick={() => setSyncScroll(!syncScroll)}
      >
        <Icon name="link" /> Scroll sync {syncScroll ? "on" : "off"}
      </Button>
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
            <code className={`cat-${span.category.toLowerCase()}`}>
              {original.slice(span.start, span.end)}
            </code>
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
