import { describe, expect, it } from "vitest";
import { type FigureOptions, male, muscleLabel, toSVG } from "./index.js";

/** The distinct values of an attribute on all drawn paths of a muscle, side or part. */
function valuesOf(attribute: "fill" | "stroke", options: FigureOptions, keyPrefix: string) {
  const paths =
    toSVG(options).match(new RegExp(`<path data-muscle="${keyPrefix}[^>]*>`, "g")) ?? [];

  return [...new Set(paths.map((path) => path.match(` ${attribute}="([^"]*)"`)?.[1]))];
}

const fillsOf = (options: FigureOptions, keyPrefix: string) => valuesOf("fill", options, keyPrefix);

describe("muscles", () => {
  it("prefers the most specific key", () => {
    const options = {
      body: male,
      muscles: {
        quads: "gray",
        "quads.left": "blue",
        "quads.outer": "red",
        "quads.outer.left": "lime",
      },
    };

    expect(fillsOf(options, "quads.outer.left")).toEqual(["lime"]);
    expect(fillsOf(options, "quads.outer.right")).toEqual(["red"]);
    expect(fillsOf(options, "quads.inner.left")).toEqual(["blue"]);
    expect(fillsOf(options, "quads.inner.right")).toEqual(["gray"]);
  });

  it("blends heatmap values and clamps them", () => {
    const scale = ["#000", "#808080", "#ff0000"];
    const fill = (value: number) =>
      fillsOf({ body: male, scale, muscles: { chest: value } }, "chest");

    expect(fill(-1)).toEqual(["#000000"]);
    expect(fill(0.25)).toEqual(["#404040"]);
    expect(fill(0.5)).toEqual(["#808080"]);
    expect(fill(2)).toEqual(["#ff0000"]);
  });

  it("treats values that are not finite as no data", () => {
    const options = { body: male, muscleColor: "gray", muscles: { chest: 0 / 0 } };

    expect(fillsOf(options, "chest")).toEqual(["gray"]);
  });

  it("rejects scale colours it cannot blend", () => {
    expect(() => toSVG({ body: male, scale: ["red"], muscles: { chest: 1 } })).toThrow(/hex/);
  });

  it("keeps the colour of selected muscles", () => {
    const options = {
      body: male,
      selectedColor: "blue",
      selected: ["chest", "biceps.left"] as const,
      muscles: { chest: "red" },
    };

    expect(fillsOf(options, "chest")).toEqual(["red"]);
    expect(fillsOf(options, "biceps.left")).toEqual(["blue"]);
    expect(fillsOf(options, "biceps.right")).not.toEqual(["blue"]);
  });

  it("outlines selected muscles with their own colour so that they stand out", () => {
    const options = { body: male, selected: ["chest"] as const, muscles: { chest: "#ff6a39" } };

    expect(valuesOf("stroke", options, "chest")).toEqual(["currentColor"]);
    expect(valuesOf("stroke", { ...options, selectedColor: "blue" }, "chest")).toEqual(["blue"]);
  });

  it("does not outline selected muscles without a colour, which would make them grow", () => {
    expect(valuesOf("stroke", { body: male, selected: ["chest"] }, "chest")).toEqual([undefined]);
  });
});

it("draws only the requested view", () => {
  expect(toSVG({ body: male, view: "front" })).not.toContain('data-muscle="glutes');
  expect(toSVG({ body: male, view: "back" })).not.toContain('data-muscle="chest');
});

it("escapes values", () => {
  const svg = toSVG({ body: male, label: '"><script>', muscles: { chest: '"><script>' } });

  expect(svg).not.toContain("<script>");
});

it("names keys in English", () => {
  expect(muscleLabel("rotatorCuffs")).toBe("Rotator cuffs");
  expect(muscleLabel("quads.outer.left")).toBe("Left outer quads");
});
