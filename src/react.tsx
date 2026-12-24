"use client";

import { forwardRef, type SVGProps } from "react";
import { createScene, DEFAULT_LABEL } from "./scene.js";
import type { FigureOptions, InteractionOptions, MuscleTarget } from "./types.js";
import { useSelection } from "./use-selection.js";
import { isPressKey, STYLES, WEB_PALETTE } from "./web.js";

export interface FigureProps
  extends
    FigureOptions,
    InteractionOptions,
    Omit<SVGProps<SVGSVGElement>, keyof FigureOptions | "children" | "ref" | "viewBox"> {
  onMuscleEnter?: (target: MuscleTarget) => void;
  onMuscleLeave?: (target: MuscleTarget) => void;
}

export const Figure = forwardRef<SVGSVGElement, FigureProps>(function Figure(props, ref) {
  const {
    body,
    view,
    muscles,
    scale,
    selected: controlledSelected,
    groupBy,
    muscleColor,
    bodyColor,
    selectedColor,
    label = DEFAULT_LABEL,
    labelFor,
    selectable,
    defaultSelected,
    onSelectedChange,
    onMusclePress,
    onMuscleEnter,
    onMuscleLeave,
    ...svgProps
  } = props;
  const { selected, press } = useSelection(controlledSelected, props);
  const interactive = Boolean(selectable || onMusclePress);
  const scene = createScene({ ...props, selected }, WEB_PALETTE);

  return (
    <svg
      role={interactive ? "group" : "img"}
      aria-label={label}
      {...svgProps}
      ref={ref}
      viewBox={scene.viewBox}
    >
      <style>{STYLES}</style>
      {scene.views.map(({ name, silhouette, groups }) => (
        <g key={name}>
          <path d={silhouette} fill={scene.bodyColor} />
          {groups.map((group) => (
            <g
              key={group.target.key}
              className="ecorche-muscle"
              onPointerEnter={() => onMuscleEnter?.(group.target)}
              onPointerLeave={() => onMuscleLeave?.(group.target)}
              {...(interactive && {
                role: "button",
                tabIndex: 0,
                "aria-label": group.label,
                "aria-pressed": selectable ? group.selected : undefined,
                onClick: () => press(group.target),
                onKeyDown: (event) => {
                  if (isPressKey(event)) {
                    event.preventDefault();
                    press(group.target);
                  }
                },
              })}
            >
              {group.paths.map((path) => (
                <path
                  key={path.d}
                  data-muscle={path.key}
                  d={path.d}
                  fill={path.fill}
                  fillOpacity={path.opacity}
                  stroke={path.stroke}
                  strokeWidth={path.strokeWidth}
                />
              ))}
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
});
