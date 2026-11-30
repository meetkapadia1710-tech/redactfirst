const labels = ["Paste", "Review", "Approve", "Feedback"];
export function Stepper({ active }: { active: number }) {
  return (
    <ol className="stepper" aria-label="Resume review steps">
      {labels.map((label, i) => (
        <li
          key={label}
          aria-current={active === i + 1 ? "step" : undefined}
          className={active === i + 1 ? "current" : active > i + 1 ? "done" : ""}
        >
          <span>{i + 1}</span>
          {label}
        </li>
      ))}
    </ol>
  );
}
