import { useState } from "react";
export function PrivacyDrawer() {
  const [open, setOpen] = useState(false);
  return (
    <section className="privacy-drawer">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        Privacy {open ? "−" : "+"}
      </button>
      {open && (
        <div className="privacy-copy">
          <p>Your original text and redaction map are kept in memory in this browser tab.</p>
          <p>
            Only the exact reviewed, approved redacted preview is sent to Firebase AI Logic for
            feedback. Detection uses on-device only mode; it does not use cloud fallback.
          </p>
          <p>
            Optional run records contain route, redaction counts, reduced-protection status, app
            version, and prompt version. They contain no resume text, tokens, or personal values.
          </p>
        </div>
      )}
    </section>
  );
}
