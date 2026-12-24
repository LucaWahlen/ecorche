/** Every muscle with the parts that can be addressed separately. */
export const MUSCLES = {
  neck: [],
  traps: [],
  frontDelts: [],
  sideDelts: [],
  rearDelts: [],
  rotatorCuffs: [],
  chest: [],
  lats: [],
  lowerBack: [],
  abs: ["upper", "lower"],
  obliques: ["upper", "lower"],
  biceps: [],
  triceps: [],
  forearms: ["outer", "inner"],
  glutes: [],
  abductors: [],
  adductors: [],
  quads: ["outer", "inner"],
  hamstrings: ["outer", "inner"],
  shins: [],
  calves: ["upper", "lower"],
} as const satisfies Record<string, readonly string[]>;

export type Muscle = keyof typeof MUSCLES;

export type Side = "left" | "right";

type PartOf<M extends Muscle> = (typeof MUSCLES)[M][number];

/** `muscle`, `muscle.side`, `muscle.part` or `muscle.part.side`. */
export type MuscleKey = {
  [M in Muscle]: M | `${M}.${Side}` | `${M}.${PartOf<M>}` | `${M}.${PartOf<M>}.${Side}`;
}[Muscle];

/** English name of a key, for example "Left outer quads" for `quads.outer.left`. */
export function muscleLabel(key: MuscleKey): string {
  const [muscle = "", ...details] = key.split(".");
  const name = muscle.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
  const label = [...details.reverse(), name].join(" ");

  return label.charAt(0).toUpperCase() + label.slice(1);
}
