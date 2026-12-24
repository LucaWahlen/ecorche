import { useState } from "react";
import type { MuscleKey } from "./muscles.js";
import { toggleSelection } from "./selection.js";
import type { InteractionOptions, MuscleTarget } from "./types.js";

/** Selection state shared by the React and React Native figures, controlled or uncontrolled. */
export function useSelection(
  controlled: readonly MuscleKey[] | undefined,
  { selectable, defaultSelected = [], onSelectedChange, onMusclePress }: InteractionOptions,
) {
  const [internal, setInternal] = useState(defaultSelected);
  const selected = controlled ?? internal;

  function press(target: MuscleTarget) {
    onMusclePress?.(target);

    if (selectable) {
      const next = toggleSelection(selected, target.key, selectable);

      setInternal(next);
      onSelectedChange?.(next);
    }
  }

  return { selected, press };
}
