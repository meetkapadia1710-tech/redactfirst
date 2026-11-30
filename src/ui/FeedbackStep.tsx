import { useState, type ReactNode } from "react";
import type { Route } from "../state/types";
import { RouteBadge } from "./RouteBadge";
import { restore } from "../redact/restore";

function warnTokens(text: string, tokens: string[]): ReactNode {
  const hits = tokens
    .flatMap((token) => {
      const positions: Array<{ start: number; end: number; value: string }> = [];
      let from = 0;
      while (true) {
        const start = text.indexOf(token, from);
        if (start < 0) break;
        positions.push({ start, end: start + token.length, value: token });
        from = start + token.length;
      }
      return positions;
    })
    .sort((a, b) => a.start - b.start);
  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const hit of hits) {
    if (hit.start < cursor) continue;
    nodes.push(text.slice(cursor, hit.start));
    nodes.push(
      <mark
        key={hit.start}
        className="token-warning"
        title="This placeholder did not match exactly"
      >
        {hit.value}
      </mark>,
    );
    cursor = hit.end;
  }
  nodes.push(text.slice(cursor));
  return nodes;
}

export function FeedbackStep({
  response,
  map,
  onReset,
  busy,
}: {
  response: { text: string; route: Route } | null;
  map: Record<string, string>;
  onReset: () => void;
  busy: boolean;
}) {
  const [showRestored, setShowRestored] = useState(false);
  const restored = response ? restore(response.text, map) : null;
  const displayed = showRestored ? (restored?.text ?? "") : (response?.text ?? "");
  const copy = async () => {
    await navigator.clipboard.writeText(displayed);
  };
  return (
    <section className="panel feedback">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Step 4 · Feedback</p>
          <h2>Your resume review</h2>
        </div>
        {response && <RouteBadge route={response.route} />}
      </div>
      {busy && (
        <p className="loading-line" role="status">
          Generating feedback…
        </p>
      )}
      {response && (
        <>
          <label className="restore-toggle">
            <input
              type="checkbox"
              checked={showRestored}
              onChange={(e) => setShowRestored(e.target.checked)}
            />
            Show restored personal details
          </label>
          <pre className="feedback-text">
            {warnTokens(displayed, restored?.alteredTokens ?? [])}
          </pre>
          {restored && (restored.missingTokens.length > 0 || restored.alteredTokens.length > 0) && (
            <div className="restore-warning">
              <p>Left as placeholders because the AI changed or dropped them.</p>
              {restored.missingTokens.length > 0 && (
                <p>
                  Missing unchanged placeholders:{" "}
                  {restored.missingTokens.map((token) => (
                    <code key={token}>{token} </code>
                  ))}
                </p>
              )}
              {restored.alteredTokens.length > 0 && (
                <p>
                  Changed placeholders are highlighted above:{" "}
                  {restored.alteredTokens.map((token) => (
                    <code key={token}>{token} </code>
                  ))}
                </p>
              )}
            </div>
          )}
          <div className="button-row">
            <button className="quiet-button" onClick={() => void copy()}>
              Copy displayed version
            </button>
            <button className="quiet-button" onClick={onReset}>
              Clear session
            </button>
          </div>
        </>
      )}
    </section>
  );
}
