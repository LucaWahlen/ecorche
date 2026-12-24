import { female, type MuscleKey } from "../src/index.js";
import { createScene } from "../src/scene.js";
import { covers } from "../src/selection.js";

/** A heatmap value from 0 to 1 or a hex colour. */
export type Paint = number | string;

export type Painted = { [Key in MuscleKey]?: Paint };

const SHAPES = [...female.front.shapes, ...female.back.shapes].map(({ muscle, part, side }) => ({
  side: [muscle, side],
  part: [muscle, part],
  full: [muscle, part, side],
}));

const toKeys = (name: "side" | "part" | "full") => [
  ...new Set(SHAPES.map((shape) => shape[name].filter(Boolean).join(".") as MuscleKey)),
];

const SHAPE_KEYS = toKeys("full");

/** Every area below a whole muscle, from broad to specific. */
const AREAS = [...toKeys("side"), ...toKeys("part"), ...SHAPE_KEYS];

const overlaps = (a: MuscleKey, b: MuscleKey) =>
  SHAPE_KEYS.some((key) => covers(a, key) && covers(b, key));

/** The painted keys that are visible in an area, or undefined where nothing is painted. */
function getSources(painted: Painted, area: MuscleKey): (MuscleKey | undefined)[] {
  // Painting every key with its own name makes the library tell which key wins for each shape.
  const names = Object.fromEntries(Object.keys(painted).map((key) => [key, key]));
  const scene = createScene({ body: female, muscles: names, muscleColor: "" });
  const paths = scene.views.flatMap((view) => view.groups.flatMap((group) => group.paths));
  const sources = paths.filter((path) => covers(area, path.key)).map((path) => path.fill);

  return [...new Set(sources)].map((source) => (source ? (source as MuscleKey) : undefined));
}

/** The paint of an area, or undefined if it has none or more than one. */
export function getPaint(painted: Painted, area: MuscleKey): Paint | undefined {
  const paints = new Set(getSources(painted, area).map((source) => source && painted[source]));

  return paints.size === 1 ? [...paints][0] : undefined;
}

export function isSelected(selected: readonly MuscleKey[], area: MuscleKey): boolean {
  return SHAPE_KEYS.filter((key) => covers(area, key)).every((key) =>
    selected.some((other) => covers(other, key)),
  );
}

/** Takes an area away from a key, for example `quads.left` from `quads`, which leaves `quads.right`. */
function subtract(painted: Painted, key: MuscleKey, area: MuscleKey): Painted {
  const rest: MuscleKey[] = [];

  for (const candidate of AREAS) {
    if (covers(key, candidate) && ![area, ...rest].some((other) => overlaps(other, candidate))) {
      rest.push(candidate);
    }
  }

  // Where another key is on top, a new and more specific one would cover it.
  const added = rest.filter((name) => getSources(painted, name).includes(key));

  return Object.fromEntries(
    Object.entries(painted).flatMap(([other, paint]) =>
      other === key ? added.map((name) => [name, paint]) : [[other, paint]],
    ),
  );
}

/** Paints an area, or clears it if it already has this paint. */
export function applyPaint(painted: Painted, area: MuscleKey, paint: Paint): Painted {
  const isClearing = getPaint(painted, area) === paint;
  let next: Painted = Object.fromEntries(
    Object.entries(painted).filter(([key]) => !covers(area, key as MuscleKey)),
  );

  if (isClearing) {
    // Broader keys below may have the same paint, and then the click would seem to do nothing.
    while (getPaint(next, area) === paint) {
      for (const source of getSources(next, area)) {
        next = subtract(next, source!, area);
      }
    }

    return next;
  }

  next[area] = paint;

  // The library prefers parts to sides, so `quads.outer` would show through a new `quads.left`.
  for (const source of getSources(next, area)) {
    if (source && source !== area) {
      next = subtract(next, source, area);
    }
  }

  return next;
}
