import type { MuscleKey, Muscle, Side } from "./muscles.js";

export type View = "front" | "back" | "both";

export interface Shape {
  muscle: Muscle;
  part?: string;
  /** The side of the body, not of the screen. Shapes on the midline have none. */
  side?: Side;
  d: string;
}

export interface BodyView {
  silhouette: string;
  shapes: Shape[];
}

export interface Body {
  front: BodyView;
  back: BodyView;
}

/** A colour, a heatmap value from 0 to 1, or a colour with opacity. */
export type MuscleValue = string | number | { color: string; opacity?: number };

export type MuscleValues = { [Key in MuscleKey]?: MuscleValue };

/** What counts as one muscle for hover, press and selection. */
export type GroupBy = "muscle" | "side" | "part" | "part.side";

export type Selectable = "single" | "multiple";

/** The muscle an event is about. `side` and `part` are set when `groupBy` includes them. */
export interface MuscleTarget {
  key: MuscleKey;
  muscle: Muscle;
  part?: string;
  side?: Side;
  view: "front" | "back";
}

export interface FigureOptions {
  body: Body;
  /** @default "both" */
  view?: View;
  /** The most specific key wins: `quads.outer.left`, `quads.outer`, `quads.left`, `quads`. */
  muscles?: MuscleValues;
  /** Hex colours that heatmap values are blended between, from 0 to 1. */
  scale?: readonly string[];
  selected?: readonly MuscleKey[];
  /** @default "muscle" */
  groupBy?: GroupBy;
  muscleColor?: string;
  bodyColor?: string;
  selectedColor?: string;
  /** Accessible name of the whole figure. */
  label?: string;
  /** Accessible name of a muscle, for example to translate it. */
  labelFor?: (key: MuscleKey) => string;
}

export interface InteractionOptions {
  selectable?: Selectable;
  /** Initial selection when the figure manages its own state. */
  defaultSelected?: readonly MuscleKey[];
  onSelectedChange?: (selected: MuscleKey[]) => void;
  onMusclePress?: (target: MuscleTarget) => void;
}
