import { type MuscleKey, muscleLabel } from "./muscles.js";
import { covers } from "./selection.js";
import type {
  BodyView,
  FigureOptions,
  GroupBy,
  MuscleTarget,
  MuscleValue,
  Shape,
  View,
} from "./types.js";

/** The bodies share these boxes, so switching between them does not move the figure. */
const VIEW_BOXES: Record<View, string> = {
  front: "14 23 496 952",
  back: "515 23 496 952",
  both: "14 23 997 952",
};

export const DEFAULT_SCALE = ["#ffd7c7", "#ffa585", "#ff6a39", "#c83e14"];

export const DEFAULT_LABEL = "Muscle figure";

export interface Palette {
  muscle: string;
  body: string;
  selected: string;
  /** Outlines selected muscles that keep their own colour, so it must stand out from any fill. */
  outline: string;
}

export const PALETTE: Palette = {
  muscle: "#c8c8c8",
  body: "#585858",
  selected: "#ff6a39",
  outline: "currentColor",
};

export interface ScenePath {
  key: MuscleKey;
  d: string;
  fill: string;
  opacity?: number;
  stroke?: string;
  strokeWidth?: number;
}

export interface SceneGroup {
  target: MuscleTarget;
  label: string;
  selected: boolean;
  paths: ScenePath[];
}

export interface SceneView {
  name: "front" | "back";
  silhouette: string;
  groups: SceneGroup[];
}

/** Everything a renderer needs to draw a figure, independent of how it draws. */
export interface Scene {
  viewBox: string;
  bodyColor: string;
  views: SceneView[];
}

function toKey(muscle: string, part?: string, side?: string): MuscleKey {
  return [muscle, part, side].filter(Boolean).join(".") as MuscleKey;
}

function findValue({ muscle, part, side }: Shape, values: FigureOptions["muscles"] = {}) {
  return (
    values[toKey(muscle, part, side)] ??
    values[toKey(muscle, part)] ??
    values[toKey(muscle, undefined, side)] ??
    values[muscle]
  );
}

function parseHex(color: string): number[] {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(color)?.[1];

  if (!hex) {
    throw new TypeError(`ecorche: scale colours must be hex like "#ef4444", got "${color}"`);
  }

  const full = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;

  return [0, 2, 4].map((start) => parseInt(full.slice(start, start + 2), 16));
}

function blend(scale: readonly string[], value: number): string {
  const stops = (scale.length > 0 ? scale : DEFAULT_SCALE).map(parseHex);
  const position = Math.min(Math.max(value, 0), 1) * (stops.length - 1);
  const index = Math.floor(position);
  const from = stops[index]!;
  const to = stops[index + 1] ?? from;
  const channels = from.map((channel, i) =>
    Math.round(channel + (to[i]! - channel) * (position - index)),
  );

  return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

function toPaint(value: MuscleValue | undefined, scale: readonly string[]) {
  if (typeof value === "number") {
    // Dividing by an empty maximum gives NaN, which should look like "no data".
    return Number.isFinite(value) ? { color: blend(scale, value) } : {};
  }

  return typeof value === "string" ? { color: value } : (value ?? {});
}

function createGroups(
  view: "front" | "back",
  shapes: Shape[],
  options: FigureOptions,
  palette: Palette,
): SceneGroup[] {
  const { groupBy = "muscle", scale = DEFAULT_SCALE, selected = [] } = options;
  const labelFor = options.labelFor ?? muscleLabel;
  const muscleColor = options.muscleColor ?? palette.muscle;
  const selectedColor = options.selectedColor ?? palette.selected;
  const outlineColor = options.selectedColor ?? palette.outline;
  const groups = new Map<MuscleKey, SceneGroup>();

  for (const shape of shapes) {
    const target = createTarget(shape, groupBy, view);
    const key = toKey(shape.muscle, shape.part, shape.side);
    const isSelected = selected.some((other) => covers(other, key));
    const paint: { color?: string; opacity?: number } = toPaint(
      findValue(shape, options.muscles),
      scale,
    );

    let group = groups.get(target.key);

    if (!group) {
      group = { target, label: labelFor(target.key), selected: true, paths: [] };
      groups.set(target.key, group);
    }

    // Without its own colour the fill already shows the selection, and an outline would close the gaps.
    const isOutlined = isSelected && paint.color !== undefined;

    group.selected &&= isSelected;
    group.paths.push({
      key,
      d: shape.d,
      fill: paint.color ?? (isSelected ? selectedColor : muscleColor),
      opacity: paint.opacity,
      stroke: isOutlined ? outlineColor : undefined,
      strokeWidth: isOutlined ? 3 : undefined,
    });
  }

  return [...groups.values()];
}

function createTarget(shape: Shape, groupBy: GroupBy, view: "front" | "back"): MuscleTarget {
  const part = groupBy.includes("part") ? shape.part : undefined;
  const side = groupBy.includes("side") ? shape.side : undefined;

  return { key: toKey(shape.muscle, part, side), muscle: shape.muscle, part, side, view };
}

export function createScene(options: FigureOptions, palette: Palette = PALETTE): Scene {
  const { body, view = "both" } = options;
  const names = view === "both" ? (["front", "back"] as const) : ([view] as const);

  return {
    viewBox: VIEW_BOXES[view],
    bodyColor: options.bodyColor ?? palette.body,
    views: names.map((name) => {
      const { silhouette, shapes }: BodyView = body[name];

      return { name, silhouette, groups: createGroups(name, shapes, options, palette) };
    }),
  };
}
