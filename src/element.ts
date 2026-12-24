import { female } from "./figures/female.js";
import { male } from "./figures/male.js";
import type { MuscleKey } from "./muscles.js";
import { createScene, DEFAULT_LABEL, type SceneGroup } from "./scene.js";
import { toggleSelection } from "./selection.js";
import type { FigureOptions, MuscleTarget, Selectable } from "./types.js";
import { isPressKey, STYLES, WEB_PALETTE } from "./web.js";

const BODIES = { male, female };

export interface FigureElementProperties extends Omit<FigureOptions, "body"> {
  /** @default "male" */
  body?: keyof typeof BODIES;
  selectable?: Selectable;
  /** Makes muscles focusable buttons without selecting them. Implied by `selectable`. */
  interactive?: boolean;
}

type PropertyName = keyof FigureElementProperties;

// Vue clears an option by assigning an empty string.
const parseText = (value: string) => value || undefined;
const parseList = (value: string) => value.split(/\s+/).filter(Boolean);
const parseBoolean = (value: string) => value !== "false";

function parseJson(value: string): unknown {
  try {
    return value ? JSON.parse(value) : undefined;
  } catch {
    console.error(`ecorche: expected JSON in an attribute, got ${value}`);
    return undefined;
  }
}

/** Every property, with the parser for string values. Functions have no attribute. */
const PROPERTIES: Record<PropertyName, ((value: string) => unknown) | undefined> = {
  body: parseText,
  view: parseText,
  muscles: parseJson,
  scale: parseJson,
  selected: parseList,
  selectable: parseText,
  interactive: parseBoolean,
  groupBy: parseText,
  muscleColor: parseText,
  bodyColor: parseText,
  selectedColor: parseText,
  label: parseText,
  labelFor: undefined,
};

const PROPERTY_NAMES = Object.keys(PROPERTIES) as PropertyName[];

const PROPERTY_BY_ATTRIBUTE = new Map(
  PROPERTY_NAMES.filter((name) => PROPERTIES[name]).map((name) => [
    name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
    name,
  ]),
);

function createSvgElement(name: string, parent: Element): SVGElement {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);

  return parent.appendChild(element);
}

function setAttributes(
  element: Element,
  attributes: Record<string, string | number | boolean | undefined>,
) {
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined) {
      element.removeAttribute(name);
    } else {
      element.setAttribute(name, String(value));
    }
  }
}

// Servers have no HTMLElement, but importing this module there must not fail.
const HTMLElementBase = globalThis.HTMLElement ?? (class {} as typeof HTMLElement);

export interface EcorcheFigureElement extends FigureElementProperties {}

export class EcorcheFigureElement extends HTMLElementBase {
  static readonly observedAttributes = [...PROPERTY_BY_ATTRIBUTE.keys()];

  #properties: FigureElementProperties = {};
  #svg: SVGElement | undefined;
  #structure = "";
  #isUpdateQueued = false;

  static {
    for (const name of PROPERTY_NAMES) {
      Object.defineProperty(this.prototype, name, {
        configurable: true,
        enumerable: true,
        get(this: EcorcheFigureElement) {
          return this.#properties[name];
        },
        set(this: EcorcheFigureElement, value: unknown) {
          const parse = PROPERTIES[name];

          // Vue, Svelte and React 19 set attributes from templates as string properties.
          this.#properties[name] = (
            typeof value === "string" && parse ? parse(value) : (value ?? undefined)
          ) as never;
          this.#queueUpdate();
        },
      });
    }
  }

  connectedCallback() {
    // Properties set before the element was defined hide the accessors, so apply them again.
    for (const name of PROPERTY_NAMES) {
      if (Object.hasOwn(this, name)) {
        const value = this[name] as never;

        delete this[name];
        this[name] = value;
      }
    }

    if (!this.shadowRoot) {
      const root = this.attachShadow({ mode: "open" });
      const styles = new CSSStyleSheet();

      styles.replaceSync(
        `:host { display: block; } :host([hidden]) { display: none; }
        svg { display: block; width: 100%; height: 100%; } ${STYLES}`,
      );
      root.adoptedStyleSheets = [styles];
      this.#svg = createSvgElement("svg", root as unknown as Element);
    }

    this.#update();
  }

  attributeChangedCallback(attribute: string, _previous: string | null, value: string | null) {
    this[PROPERTY_BY_ATTRIBUTE.get(attribute)!] = value as never;
  }

  /** Setting several properties in a row leads to one update. */
  #queueUpdate() {
    if (this.#isUpdateQueued) {
      return;
    }

    this.#isUpdateQueued = true;
    queueMicrotask(() => {
      if (this.#isUpdateQueued) {
        this.#update();
      }
    });
  }

  #update() {
    this.#isUpdateQueued = false;

    if (!this.#svg) {
      return;
    }

    const { body = "male", view = "both", groupBy = "muscle", selectable } = this;
    const interactive = Boolean(this.interactive || selectable);
    const scene = createScene(
      { ...this.#properties, body: BODIES[body] ?? male, view, groupBy },
      WEB_PALETTE,
    );
    const groups = scene.views.flatMap((sceneView) => sceneView.groups);
    const structure = [body, view, groupBy].join();

    // Reusing elements keeps focus and lets colours transition.
    if (structure !== this.#structure) {
      this.#structure = structure;
      this.#svg.replaceChildren();

      for (const { silhouette, groups } of scene.views) {
        setAttributes(createSvgElement("path", this.#svg), { part: "body", d: silhouette });
        groups.forEach((group) => this.#createGroup(group));
      }
    }

    setAttributes(this.#svg, {
      viewBox: scene.viewBox,
      role: interactive ? "group" : "img",
      "aria-label": this.label ?? DEFAULT_LABEL,
    });

    for (const silhouette of this.#svg.querySelectorAll("[part=body]")) {
      setAttributes(silhouette, { fill: scene.bodyColor });
    }

    this.#svg.querySelectorAll(".ecorche-muscle").forEach((element, index) => {
      const group = groups[index]!;

      setAttributes(element, {
        role: interactive ? "button" : undefined,
        tabindex: interactive ? 0 : undefined,
        "aria-label": interactive ? group.label : undefined,
        "aria-pressed": selectable ? group.selected : undefined,
      });
      group.paths.forEach((path, pathIndex) =>
        setAttributes(element.children[pathIndex]!, {
          fill: path.fill,
          "fill-opacity": path.opacity,
          stroke: path.stroke,
          "stroke-width": path.strokeWidth,
        }),
      );
    });
  }

  #createGroup({ target, paths }: SceneGroup) {
    const element = createSvgElement("g", this.#svg!);

    setAttributes(element, { class: "ecorche-muscle" });

    for (const path of paths) {
      setAttributes(createSvgElement("path", element), {
        part: `muscle ${path.key.replaceAll(".", " ")}`,
        "data-muscle": path.key,
        d: path.d,
      });
    }

    element.addEventListener("pointerenter", () => this.#emit("muscle-enter", target));
    element.addEventListener("pointerleave", () => this.#emit("muscle-leave", target));
    element.addEventListener("click", () => this.#press(target));
    element.addEventListener("keydown", (event) => {
      if (isPressKey(event)) {
        event.preventDefault();
        this.#press(target);
      }
    });
  }

  #press(target: MuscleTarget) {
    this.#emit("muscle-press", target);

    if (this.selectable) {
      this.selected = toggleSelection(this.selected ?? [], target.key, this.selectable);
      this.#emit("selected-change", this.selected);
    }
  }

  #emit(type: string, detail: MuscleTarget | readonly MuscleKey[]) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "ecorche-figure": EcorcheFigureElement;
  }
}

if (globalThis.customElements && !customElements.get("ecorche-figure")) {
  customElements.define("ecorche-figure", EcorcheFigureElement);
}
