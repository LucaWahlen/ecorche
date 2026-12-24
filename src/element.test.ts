// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { EcorcheFigureElement } from "./element.js";

function mount(html: string) {
  document.body.innerHTML = html;

  return document.querySelector("ecorche-figure")!;
}

function find(figure: Element, selector: string) {
  return figure.shadowRoot!.querySelector<SVGElement>(selector)!;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("attributes and properties", () => {
  it("reads attributes", () => {
    const figure = mount(
      `<ecorche-figure view="front" selected="abs chest.left" muscles='{"biceps":"red"}'></ecorche-figure>`,
    );

    expect(find(figure, '[data-muscle^="biceps"]').getAttribute("fill")).toBe("red");
    expect(find(figure, '[data-muscle^="glutes"]')).toBeNull();
    expect(figure.selected).toEqual(["abs", "chest.left"]);
  });

  it("updates once for several changes and keeps the elements", async () => {
    const figure = mount(`<ecorche-figure></ecorche-figure>`);
    const chest = find(figure, '[data-muscle^="chest"]');

    figure.muscles = { chest: "red" };
    figure.muscles = { chest: "blue" };
    await Promise.resolve();

    expect(chest.isConnected).toBe(true);
    expect(chest.getAttribute("fill")).toBe("blue");
  });

  it("applies properties set before the element was defined", () => {
    const figure = document.createElement("ecorche-figure");

    Object.defineProperty(figure, "view", { value: "front", configurable: true, enumerable: true });
    document.body.append(figure);

    expect(find(figure, '[data-muscle^="glutes"]')).toBeNull();
    expect(Object.hasOwn(figure, "view")).toBe(false);
  });

  it("parses strings that frameworks set as properties", async () => {
    const figure = mount(`<ecorche-figure></ecorche-figure>`);

    Object.assign(figure, { selected: "abs chest", muscles: '{"biceps":"red"}', interactive: "" });
    await Promise.resolve();

    expect(figure.selected).toEqual(["abs", "chest"]);
    expect(find(figure, '[data-muscle^="biceps"]').getAttribute("fill")).toBe("red");
    expect(find(figure, "[role=button]")).not.toBeNull();
  });

  it.each([null, ""])("falls back to defaults when a framework sets %j", async (empty) => {
    const figure = mount(`<ecorche-figure view="front"></ecorche-figure>`);

    Object.assign(figure, { view: empty, selected: empty, muscles: empty });
    await Promise.resolve();

    expect(find(figure, '[data-muscle^="glutes"]')).not.toBeNull();
  });

  it("reports invalid JSON without breaking", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const figure = mount(`<ecorche-figure muscles="{chest}"></ecorche-figure>`);

    expect(error).toHaveBeenCalledOnce();
    expect(find(figure, '[data-muscle^="chest"]')).not.toBeNull();
  });
});

describe("interaction", () => {
  it("selects by pointer and keyboard", async () => {
    const figure = mount(`<ecorche-figure selectable="multiple" group-by="side"></ecorche-figure>`);
    const changes: unknown[] = [];

    figure.addEventListener("selected-change", (event) =>
      changes.push((event as CustomEvent).detail),
    );

    const button = find(figure, '[aria-label="Left biceps"]');

    button.dispatchEvent(new MouseEvent("click"));
    await Promise.resolve();
    expect(button.getAttribute("aria-pressed")).toBe("true");

    button.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(changes).toEqual([["biceps.left"], []]);
  });

  it("reports the pressed muscle without selecting it", () => {
    const figure = mount(`<ecorche-figure interactive view="back"></ecorche-figure>`);
    const onPress = vi.fn();

    figure.addEventListener("muscle-press", (event) => onPress((event as CustomEvent).detail));
    find(figure, '[aria-label="Glutes"]').dispatchEvent(new MouseEvent("click"));

    expect(onPress).toHaveBeenCalledWith(
      expect.objectContaining({ key: "glutes", muscle: "glutes", view: "back" }),
    );
    expect(figure.selected).toBeUndefined();
  });

  it("is a plain image by default", () => {
    const figure = mount(`<ecorche-figure label="Push day"></ecorche-figure>`);

    expect(find(figure, "svg").getAttribute("role")).toBe("img");
    expect(find(figure, "svg").getAttribute("aria-label")).toBe("Push day");
    expect(find(figure, "[role=button]")).toBeNull();
  });
});

it("registers itself", () => {
  expect(customElements.get("ecorche-figure")).toBe(EcorcheFigureElement);
});
