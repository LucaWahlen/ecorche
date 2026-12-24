import { male } from "../src/index.js";
import { createScene, DEFAULT_SCALE, PALETTE } from "../src/scene.js";
import type { Paint } from "./paint.js";

export interface Theme {
  muscleColor: string;
  bodyColor: string;
  selectedColor: string;
  scale: readonly string[];
}

export const DEFAULT_THEME: Theme = {
  muscleColor: PALETTE.muscle,
  bodyColor: PALETTE.body,
  selectedColor: PALETTE.selected,
  scale: DEFAULT_SCALE,
};

/** The parts of a theme that differ from the defaults. */
export function getChanges(theme: Theme): Partial<Theme> {
  return Object.fromEntries(
    Object.entries(theme).filter(
      ([name, value]) => String(value) !== String(DEFAULT_THEME[name as keyof Theme]),
    ),
  );
}

/** Lets the library blend, so a swatch always matches the figure. */
export function toColour(paint: Paint, scale: readonly string[]): string {
  const scene = createScene({ body: male, view: "front", muscles: { chest: paint }, scale });
  const chest = scene.views[0]!.groups.find((group) => group.target.muscle === "chest")!;

  return chest.paths[0]!.fill;
}

/** Reads what people type into a value field: 0 to 1, or a hex colour. */
export function parsePaint(text: string): Paint | undefined {
  const trimmed = text.trim();
  const value = Number(trimmed.replace(",", "."));

  if (trimmed && value >= 0 && value <= 1) {
    return value;
  }

  const hex = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(trimmed)?.[1]?.toLowerCase();

  // Colour inputs only accept the long form.
  return hex && `#${hex.length === 3 ? hex.replace(/./g, "$&$&") : hex}`;
}
