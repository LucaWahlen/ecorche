// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { male } from "./index.js";
import { Figure } from "./react.js";

afterEach(cleanup);

it("manages its own selection", () => {
  const onSelectedChange = vi.fn();

  render(
    <Figure
      body={male}
      view="front"
      selectable="multiple"
      defaultSelected={["abs"]}
      onSelectedChange={onSelectedChange}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Chest" }));
  fireEvent.keyDown(screen.getByRole("button", { name: "Abs" }), { key: " " });

  expect(onSelectedChange.mock.calls).toEqual([[["abs", "chest"]], [["chest"]]]);
  expect(screen.getByRole("button", { name: "Chest", pressed: true })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Abs", pressed: false })).toBeTruthy();
});

it("leaves controlled selection to the parent", () => {
  render(<Figure body={male} view="front" selectable="single" selected={[]} />);
  fireEvent.click(screen.getByRole("button", { name: "Chest" }));

  expect(screen.queryByRole("button", { pressed: true })).toBeNull();
});

it("reports hovered muscles and passes other props to the svg", () => {
  const onMuscleEnter = vi.fn();
  const { container } = render(
    <Figure body={male} groupBy="part.side" className="mine" onMuscleEnter={onMuscleEnter} />,
  );

  fireEvent.pointerEnter(
    container.querySelector('[data-muscle="quads.outer.left"]')!.parentElement!,
  );

  expect(onMuscleEnter).toHaveBeenCalledWith({
    key: "quads.outer.left",
    muscle: "quads",
    part: "outer",
    side: "left",
    view: "front",
  });
  expect(container.querySelector("svg.mine")).not.toBeNull();
});

it("renders on the server without attributes React does not know", () => {
  const error = vi.spyOn(console, "error");
  const html = renderToString(
    <Figure body={male} selectable="single" muscles={{ chest: "red" }} />,
  );

  expect(html).toContain('fill="red"');
  expect(error).not.toHaveBeenCalled();
});
