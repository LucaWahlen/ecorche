import { createScene, DEFAULT_LABEL } from "./scene.js";
import type { FigureOptions } from "./types.js";

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };

function tag(name: string, attributes: Record<string, string | number | undefined>, content = "") {
  const serialized = Object.entries(attributes)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ` ${key}="${String(value).replace(/[&<>"]/g, (c) => ENTITIES[c]!)}"`)
    .join("");

  return `<${name}${serialized}>${content}</${name}>`;
}

/** Renders a static SVG string. Needs no DOM, so it works on servers and in build scripts. */
export function toSVG(options: FigureOptions): string {
  const scene = createScene(options);
  const content = scene.views.map(({ silhouette, groups }) => {
    const muscles = groups.flatMap((group) =>
      group.paths.map((path) =>
        tag("path", {
          "data-muscle": path.key,
          d: path.d,
          fill: path.fill,
          "fill-opacity": path.opacity,
          stroke: path.stroke,
          "stroke-width": path.strokeWidth,
        }),
      ),
    );

    return tag("path", { d: silhouette, fill: scene.bodyColor }) + muscles.join("");
  });

  return tag(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      viewBox: scene.viewBox,
      role: "img",
      "aria-label": options.label ?? DEFAULT_LABEL,
    },
    content.join(""),
  );
}
