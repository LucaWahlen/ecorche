import { describe, expect, it } from "vitest";
import { type Body, female, male, MUSCLES } from "./index.js";

function keysOf(body: Body) {
  return [...body.front.shapes, ...body.back.shapes].map(({ muscle, part, side }) =>
    [muscle, part, side].filter(Boolean).join("."),
  );
}

describe.each([
  ["male", male],
  ["female", female],
])("%s figure", (_name, body) => {
  it.each(Object.entries(MUSCLES))("draws %s on both sides with all parts", (muscle, parts) => {
    const keys = keysOf(body).filter((key) => key.split(".")[0] === muscle);

    expect(keys.some((key) => key.endsWith(".left"))).toBe(true);
    expect(keys.some((key) => key.endsWith(".right"))).toBe(true);

    for (const part of parts) {
      expect(keys.some((key) => key.split(".")[1] === part)).toBe(true);
    }
  });

  it.each(["front", "back"] as const)(
    "puts sides where the body has them in the %s view",
    (view) => {
      const startX = (d: string) => Number(/^m(-?[\d.]+)/i.exec(d)![1]);
      const { shapes } = body[view];
      const right = shapes.filter(({ side }) => side === "right").map(({ d }) => startX(d));
      const left = shapes.filter(({ side }) => side === "left").map(({ d }) => startX(d));

      if (view === "front") {
        expect(Math.max(...right)).toBeLessThan(Math.min(...left));
      } else {
        expect(Math.max(...left)).toBeLessThan(Math.min(...right));
      }
    },
  );
});

it("labels both figures identically", () => {
  expect(keysOf(female).sort()).toEqual(keysOf(male).sort());
});
