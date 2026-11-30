import { useRef, useState } from "react";
import type { Category, Span } from "../state/types";
import { sampleResume } from "../samples/sampleResume";
import { Button, Icon } from "./m3";
const categories: Category[] = [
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
export function InputStep({
  value,
  onChange,
  onAnalyze,
  onAddManual,
  busy,
}: {
  value: string;
  onChange: (value: string) => void;
  onAnalyze: () => void;
  onAddManual: (span: Span) => void;
  busy: boolean;
}) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [category, setCategory] = useState<Category>("OTHER");
  const [selectionNotice, setSelectionNotice] = useState("");
  const addSelection = () => {
    const el = textarea.current;
    if (!el || el.selectionStart === el.selectionEnd) {
      setSelectionNotice("Select a phrase in the resume first.");
      return;
    }
    onAddManual({
      id: `manual-${el.selectionStart}-${el.selectionEnd}-${Date.now()}`,
      start: el.selectionStart,
      end: el.selectionEnd,
      category,
      source: "manual",
      enabled: true,
    });
    setSelectionNotice("Manual redaction added.");
  };
  const readFile = async (file?: File) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".txt")) {
      setSelectionNotice("Only .txt files are supported. PDF extraction is not installed.");
      return;
    }
    onChange(await file.text());
  };
  return (
    <section className="panel input-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Step 1 · Paste</p>
          <h2>Your resume stays in this tab for review</h2>
        </div>
        <Button variant="tonal" className="sample-button" onClick={() => onChange(sampleResume)}>
          <Icon name="sample" /> Try sample resume
        </Button>
      </div>
      <label htmlFor="resume-text">Resume text</label>
      <textarea
        id="resume-text"
        ref={textarea}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste resume text here"
        rows={16}
        autoComplete="off"
        spellCheck={false}
      />
      <div className="input-tools">
        <label className="file-button">
          <Icon name="file" /> Upload .txt
          <input
            type="file"
            accept=".txt,text/plain"
            onChange={(e) => void readFile(e.currentTarget.files?.[0])}
          />
        </label>
        <div className="manual-tool">
          <label htmlFor="manual-category">Selected text category</label>
          <select
            id="manual-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
          >
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <button type="button" className="quiet-button" onClick={addSelection}>
            Add selected text as redaction
          </button>
        </div>
        <span aria-live="polite">{selectionNotice}</span>
      </div>
      <Button size="l" disabled={!value.trim() || busy} onClick={onAnalyze}>
        {busy ? "Checking details…" : "Find personal details"} <Icon name="detect" />
      </Button>
      <p className="helper">
        Detection runs locally. If the on-device model is unavailable, basic pattern checks continue
        and the banner will explain the limitation.
      </p>
    </section>
  );
}
