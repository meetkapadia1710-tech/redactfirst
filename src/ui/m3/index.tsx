import { useState } from "react";
import type {
  ButtonHTMLAttributes,
  ReactNode,
  HTMLAttributes,
  InputHTMLAttributes,
  KeyboardEvent as ReactKeyboardEvent,
} from "react";

type ButtonVariant = "filled" | "tonal" | "outlined" | "elevated" | "text";
export function Button({
  variant = "filled",
  size = "m",
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "xs" | "s" | "m" | "l" | "xl";
}) {
  return (
    <button className={`m3-button m3-${variant} m3-size-${size} ${className}`} {...props}>
      {children}
    </button>
  );
}

const icons = {
  shield: "shield_lock",
  privacy: "verified_user",
  file: "upload_file",
  sample: "auto_awesome",
  detect: "manage_search",
  check: "check",
  cloud: "cloud",
  device: "memory",
  copy: "content_copy",
  clear: "delete_sweep",
  info: "info",
  warning: "warning",
  link: "link",
  done: "check_circle",
  resume: "description",
  right: "arrow_forward",
  lock: "lock",
  close: "close",
} as const;
export type IconName = keyof typeof icons;
export function Icon({ name, decorative = true }: { name: IconName; decorative?: boolean }) {
  return (
    <span className="material-symbols-rounded m3-icon" aria-hidden={decorative}>
      {icons[name]}
    </span>
  );
}

export function Chip({
  children,
  className = "",
  ...props
}: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={`m3-chip ${className}`} {...props}>
      {children}
    </span>
  );
}

export function Card({
  children,
  className = "",
  ...props
}: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={`m3-card ${className}`} {...props}>
      {children}
    </section>
  );
}

export function Checkbox(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} type="checkbox" className={`m3-checkbox ${props.className ?? ""}`} />;
}
export function Switch(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      role="switch"
      type="checkbox"
      className={`m3-switch ${props.className ?? ""}`}
    />
  );
}
export function RadioButton(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} type="radio" className={`m3-radio ${props.className ?? ""}`} />;
}
export function ButtonGroup({
  children,
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    props.onKeyDown?.(event);
    if (
      event.defaultPrevented ||
      !["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)
    )
      return;
    const buttons = [
      ...event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
    ];
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (current < 0 || buttons.length === 0) return;
    event.preventDefault();
    const forward = event.key === "ArrowRight" || event.key === "ArrowDown";
    buttons[(current + (forward ? 1 : -1) + buttons.length) % buttons.length]?.focus();
  };
  return (
    <div
      role="group"
      className={`m3-button-group ${className}`}
      {...props}
      onKeyDown={handleKeyDown}
    >
      {children}
    </div>
  );
}
export function ConnectedButtonGroup({
  children,
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <ButtonGroup className={`m3-connected-group ${className}`} {...props}>
      {children}
    </ButtonGroup>
  );
}
export function Divider() {
  return <hr className="m3-divider" />;
}
export function List({ children, className = "", ...props }: HTMLAttributes<HTMLUListElement>) {
  return (
    <ul className={`m3-list ${className}`} {...props}>
      {children}
    </ul>
  );
}
export function ListItem({ children, className = "", ...props }: HTMLAttributes<HTMLLIElement>) {
  return (
    <li className={`m3-list-item ${className}`} {...props}>
      {children}
    </li>
  );
}
export function LinearProgress({ value, label = "Progress" }: { value: number; label?: string }) {
  const bounded = Math.max(0, Math.min(100, value));
  return (
    <div
      className="m3-linear-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={bounded}
    >
      <span style={{ width: `${bounded}%` }} />
    </div>
  );
}
export function LoadingIndicator({ label = "Loading" }: { label?: string }) {
  return (
    <span className="m3-loading-indicator" role="status" aria-label={label}>
      <i />
      <i />
      <i />
    </span>
  );
}
export function Toolbar({ children, className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`m3-toolbar ${className}`} {...props}>
      {children}
    </div>
  );
}
export function TextField(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`m3-text-field ${props.className ?? ""}`} />;
}
export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`m3-text-area ${props.className ?? ""}`} />;
}

export function ThemePreview() {
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark">("light");
  return (
    <main className="theme-preview app-shell" data-theme={previewTheme}>
      <header className="topbar">
        <a className="brand" href="/">
          RedactFirst
        </a>
        <h1>Material 3 Expressive tokens</h1>
      </header>
      <section className="preview-grid">
        <article className="preview-token-card">
          <h2>Color roles</h2>
          {["primary", "secondary", "tertiary", "error", "success", "warning", "info"].map(
            (role) => (
              <div className="swatch-row" key={role}>
                <span className={`swatch swatch-${role}`} />
                {role}
              </div>
            ),
          )}
        </article>
        <article className="preview-token-card">
          <h2>Type scale</h2>
          {["display-large", "headline-medium", "title-large", "body-large", "label-large"].map(
            (role) => (
              <p className={`type-${role}`} key={role}>
                {role}
              </p>
            ),
          )}
        </article>
        <article className="preview-token-card">
          <h2>Shapes</h2>
          <div className="shape-samples">
            {["xs", "sm", "md", "lg", "xl", "xxl"].map((x) => (
              <span className={`shape-${x}`} key={x}>
                {x}
              </span>
            ))}
          </div>
        </article>
        <article className="preview-token-card">
          <h2>Motion</h2>
          <Button onClick={(e) => e.currentTarget.classList.toggle("motion-demo")}>
            Press to preview
          </Button>
          <p>Spatial and effects approximations; reduced-motion settings shorten motion.</p>
        </article>
      </section>
      <Button
        variant="outlined"
        onClick={() => setPreviewTheme(previewTheme === "dark" ? "light" : "dark")}
      >
        Switch preview theme
      </Button>
    </main>
  );
}
