/* global URL, console, process */
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/theme/tokens.css", import.meta.url), "utf8");
const lightBlock = css.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
const darkBlock = css.match(/\[data-theme="dark"\]\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
const vars = (block) =>
  Object.fromEntries(
    [...block.matchAll(/(--[\w-]+)\s*:\s*(#[\da-fA-F]{6})/g)].map(([, key, value]) => [key, value]),
  );
const luminance = (hex) => {
  const [r, g, b] = hex
    .slice(1)
    .match(/.{2}/g)
    .map((part) => parseInt(part, 16) / 255)
    .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (foreground, background) => {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};
const pairs = [
  ["on-primary", "primary"],
  ["on-primary-container", "primary-container"],
  ["on-secondary", "secondary"],
  ["on-secondary-container", "secondary-container"],
  ["on-tertiary", "tertiary"],
  ["on-tertiary-container", "tertiary-container"],
  ["on-error", "error"],
  ["on-error-container", "error-container"],
  ["on-background", "background"],
  ["on-surface", "surface"],
  ["on-surface-variant", "surface-variant"],
  ["on-primary-fixed", "primary-fixed"],
  ["on-primary-fixed-variant", "primary-fixed"],
  ["on-secondary-fixed", "secondary-fixed"],
  ["on-secondary-fixed-variant", "secondary-fixed"],
  ["on-tertiary-fixed", "tertiary-fixed"],
  ["on-tertiary-fixed-variant", "tertiary-fixed"],
  ["on-success", "success"],
  ["on-success-container", "success-container"],
  ["on-warning", "warning"],
  ["on-warning-container", "warning-container"],
  ["on-info", "info"],
  ["on-info-container", "info-container"],
  ["on-cat-name", "cat-name"],
  ["on-cat-email", "cat-email"],
  ["on-cat-phone", "cat-phone"],
  ["on-cat-address", "cat-address"],
  ["on-cat-url", "cat-url"],
  ["on-cat-id", "cat-id"],
  ["on-cat-card", "cat-card"],
  ["on-cat-date", "cat-date"],
  ["on-cat-org", "cat-org"],
];
let failures = 0;
let checked = 0;
let lowest = { value: Infinity, scheme: "", foreground: "", background: "" };
for (const [scheme, block] of [
  ["light", lightBlock],
  ["dark", darkBlock],
]) {
  const colors = vars(block);
  for (const [foreground, background] of pairs) {
    const fg = colors[`--md-sys-color-${foreground}`] ?? colors[`--${foreground}`];
    const bg = colors[`--md-sys-color-${background}`] ?? colors[`--${background}`];
    if (!fg || !bg) continue;
    const value = ratio(fg, bg);
    checked++;
    if (value < lowest.value) lowest = { value, scheme, foreground, background };
    if (value < 4.5) {
      failures++;
      console.error(
        `${scheme}: ${foreground} on ${background} = ${value.toFixed(2)}:1 (below 4.5:1)`,
      );
    }
  }
}
if (failures) process.exitCode = 1;
else
  console.log(
    `Token contrast audit passed: ${checked} semantic and detection pairs; lowest ${lowest.value.toFixed(2)}:1 (${lowest.scheme}: ${lowest.foreground} on ${lowest.background}).`,
  );
