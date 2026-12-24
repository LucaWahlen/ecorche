import { G, Path, Svg, type SvgProps } from "react-native-svg";
import { createScene, DEFAULT_LABEL } from "./scene.js";
import type { FigureOptions, InteractionOptions } from "./types.js";
import { useSelection } from "./use-selection.js";

export interface FigureProps
  extends
    FigureOptions,
    InteractionOptions,
    Omit<SvgProps, keyof FigureOptions | "children" | "viewBox"> {}

export function Figure(props: FigureProps) {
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
    ...svgProps
  } = props;
  const { selected, press } = useSelection(controlledSelected, props);
  const interactive = Boolean(selectable || onMusclePress);
  const scene = createScene({ ...props, selected });

  return (
    <Svg
      accessible={!interactive}
      accessibilityRole={interactive ? undefined : "image"}
      accessibilityLabel={label}
      {...svgProps}
      viewBox={scene.viewBox}
    >
      {scene.views.map(({ name, silhouette, groups }) => (
        <G key={name}>
          <Path d={silhouette} fill={scene.bodyColor} />
          {groups.map((group) => (
            <G
              key={group.target.key}
              {...(interactive && {
                accessible: true,
                accessibilityLabel: group.label,
                onPress: () => press(group.target),
              })}
            >
              {group.paths.map((path) => (
                <Path
                  key={path.d}
                  d={path.d}
                  fill={path.fill}
                  fillOpacity={path.opacity}
                  stroke={path.stroke}
                  strokeWidth={path.strokeWidth}
                />
              ))}
            </G>
          ))}
        </G>
      ))}
    </Svg>
  );
}
