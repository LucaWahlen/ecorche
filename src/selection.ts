import type { MuscleKey } from "./muscles.js";
import type { Selectable } from "./types.js";

/** Whether `outer` includes everything `inner` refers to, as `quads` does for `quads.left`. */
export function covers(outer: MuscleKey, inner: MuscleKey): boolean {
  const segments = inner.split(".");

  return outer.split(".").every((segment) => segments.includes(segment));
}

export function toggleSelection(
  selected: readonly MuscleKey[],
  key: MuscleKey,
  mode: Selectable,
): MuscleKey[] {
  const remaining = selected.filter((other) => !covers(other, key));
  const wasSelected = remaining.length < selected.length;

  if (mode === "single") {
    return wasSelected ? [] : [key];
  }

  return wasSelected ? remaining : [...remaining.filter((other) => !covers(key, other)), key];
}
