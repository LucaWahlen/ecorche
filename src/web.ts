import { PALETTE, type Palette } from "./scene.js";

/** Lets pages theme figures with CSS variables. */
export const WEB_PALETTE: Palette = {
  muscle: `var(--ecorche-muscle, ${PALETTE.muscle})`,
  body: `var(--ecorche-body, ${PALETTE.body})`,
  selected: `var(--ecorche-selected, ${PALETTE.selected})`,
  outline: `var(--ecorche-selected, ${PALETTE.outline})`,
};

export const STYLES = `
.ecorche-muscle path { transition: fill 0.2s, fill-opacity 0.2s, stroke 0.2s; }
.ecorche-muscle[role=button] { cursor: pointer; outline: none; transition: opacity 0.2s; }
.ecorche-muscle[role=button]:focus-visible path {
  stroke: var(--ecorche-focus, #3b82f6);
  stroke-width: 5;
}
@media (hover: hover) {
  .ecorche-muscle[role=button]:hover { opacity: 0.75; }
}
@media (prefers-reduced-motion: reduce) {
  .ecorche-muscle, .ecorche-muscle path { transition: none !important; }
}
`;

export function isPressKey(event: { key: string }): boolean {
  return event.key === "Enter" || event.key === " ";
}
