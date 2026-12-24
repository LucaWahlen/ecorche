// @vitest-environment happy-dom
import { cleanup, fireEvent, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { male } from "./index.js";
import { Figure } from "./native.js";

interface StubProps {
  children?: ReactNode;
  accessibilityLabel?: string;
  onPress?: () => void;
  d?: string;
  fill?: string;
}

vi.mock("react-native-svg", () => ({
  Svg: ({ children }: StubProps) => <svg>{children}</svg>,
  G: ({ children, accessibilityLabel, onPress }: StubProps) => (
    <g aria-label={accessibilityLabel} onClick={onPress}>
      {children}
    </g>
  ),
  Path: ({ d, fill }: StubProps) => <path d={d} fill={fill} />,
}));

afterEach(cleanup);

it("selects pressed muscles and uses plain colours", () => {
  const onSelectedChange = vi.fn();
  const { container, getByLabelText } = render(
    <Figure body={male} view="front" selectable="multiple" onSelectedChange={onSelectedChange} />,
  );

  fireEvent.click(getByLabelText("Chest"));

  expect(onSelectedChange).toHaveBeenCalledWith(["chest"]);
  expect(getByLabelText("Chest").querySelector("path")!.getAttribute("fill")).toBe("#ff6a39");
  expect(container.innerHTML).not.toContain("var(");
});
