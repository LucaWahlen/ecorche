import { expect, it } from "vitest";
import { toggleSelection } from "./selection.js";

it("adds and removes keys", () => {
  expect(toggleSelection(["chest"], "abs", "multiple")).toEqual(["chest", "abs"]);
  expect(toggleSelection(["chest", "abs"], "abs", "multiple")).toEqual(["chest"]);
});

it("replaces the key in single mode", () => {
  expect(toggleSelection(["chest"], "abs", "single")).toEqual(["abs"]);
  expect(toggleSelection(["abs"], "abs", "single")).toEqual([]);
});

it("never keeps a key next to one that covers it", () => {
  expect(toggleSelection(["quads.left", "abs"], "quads", "multiple")).toEqual(["abs", "quads"]);
  expect(toggleSelection(["quads", "abs"], "quads.outer", "multiple")).toEqual(["abs"]);
});
