import { EcorcheFigureElement, type FigureElementProperties } from "../src/element.js";
import { type MuscleKey, muscleLabel, type MuscleTarget } from "../src/index.js";
import { covers } from "../src/selection.js";
import { DEFAULT_THEME, getChanges, type Theme, toColour } from "./colours.js";
import { createList } from "./list.js";
import { applyPaint, getPaint, isSelected, type Paint, type Painted } from "./paint.js";
import { createSnippet, type Framework, type SnippetOptions } from "./snippet.js";
import { initThemeToggle } from "./theme-toggle.js";

type Settings = Required<Pick<FigureElementProperties, "body" | "view" | "groupBy">> & {
  mode: "paint" | "select";
  brush: string;
  framework: Framework;
};

const find = <E extends HTMLElement>(selector: string) => document.querySelector<E>(selector)!;
const findAll = <E extends HTMLElement>(selector: string) => [
  ...document.querySelectorAll<E>(selector),
];

const form = find<HTMLFormElement>("#controls");
const brush = find<HTMLFieldSetElement>("#brush");
const customColour = find<HTMLInputElement>("#custom");
const themeInputs = findAll<HTMLInputElement>("#theme input");
const code = find("#code");
const copyButton = find("#copy");
const canHover = matchMedia("(hover: hover)").matches;
const click = canHover ? "click" : "tap";

// "sideEffects" in package.json only covers dist, so builds drop bare imports, also of the element.
const figure = new EcorcheFigureElement();

let painted: Painted = {
  chest: 1,
  "quads.outer": 0.67,
  "biceps.left": 0.33,
  "calves.upper": 0.33,
};
let selected: readonly MuscleKey[] = [];
let theme = DEFAULT_THEME;
let hovered: MuscleKey | undefined;
let focused: MuscleKey | undefined;
let copiedTimer = 0;

const getSettings = () => Object.fromEntries(new FormData(form)) as unknown as Settings;

const renderList = createList({
  change(key, paint) {
    painted = { ...painted, [key]: paint };
    render();
  },
  remove(key) {
    if (getSettings().mode === "select") {
      selected = selected.filter((other) => other !== key);
    } else {
      const { [key]: _removed, ...rest } = painted;

      painted = rest;
    }

    render();
  },
  highlight,
});

/** Fades everything else instead of outlining the area, which would make it look bigger. */
function highlight(area: MuscleKey | undefined) {
  const paths = [...figure.shadowRoot!.querySelectorAll<SVGPathElement>("[data-muscle]")];
  const isInArea = (path: SVGPathElement) =>
    area !== undefined && covers(area, path.dataset.muscle as MuscleKey);
  const isVisible = paths.some(isInArea);

  for (const path of paths) {
    path.style.opacity = isVisible && !isInArea(path) ? "0.3" : "";
  }
}

/** Also the source of the code, so the two cannot drift apart. */
function getOptions({ body, view, groupBy, mode }: Settings): SnippetOptions {
  const isSelecting = mode === "select";

  return {
    ...(body !== "male" && { body }),
    ...(view !== "both" && { view }),
    ...(Object.keys(painted).length > 0 && { muscles: painted }),
    ...getChanges(theme),
    ...(isSelecting && { selectable: "multiple" }),
    ...(isSelecting && groupBy !== "muscle" && { groupBy }),
    ...(isSelecting && selected.length > 0 && { selected }),
  };
}

function render() {
  const settings = getSettings();
  const options = getOptions(settings);
  const isSelecting = settings.mode === "select";
  const paints = Object.entries(painted) as [MuscleKey, Paint][];
  const items = isSelecting
    ? selected.map((key) => ({ key }))
    : paints.map(([key, paint]) => ({ key, paint, colour: toColour(paint, theme.scale) }));

  Object.assign(figure, {
    body: undefined,
    view: undefined,
    muscles: undefined,
    muscleColor: undefined,
    bodyColor: undefined,
    selectedColor: undefined,
    scale: undefined,
    selectable: undefined,
    selected: undefined,
    ...options,
    groupBy: settings.groupBy,
    interactive: true,
  });

  brush.disabled = isSelecting;
  brush.querySelectorAll("label").forEach((label) => {
    label.style.setProperty("--colour", toColour(Number(label.dataset.tip), theme.scale));
  });

  find("#list-title").textContent = isSelecting ? "Selected" : "Painted";
  find("#clear").setAttribute("aria-label", isSelecting ? "Clear selection" : "Clear paint");
  find("#empty").hidden = items.length > 0;
  find("#empty").textContent = `Nothing yet, ${click} a muscle to ${settings.mode} it.`;
  renderList(items);

  const { scale, ...colours } = theme;

  [...Object.values(colours), ...scale].forEach((colour, index) => {
    const input = themeInputs[index]!;
    const output = input.parentElement!.querySelector("output");

    input.value = colour;

    if (output) {
      output.textContent = colour;
    }
  });

  code.textContent = createSnippet(settings.framework, options);
  resetCopyButton();
  renderCaption();
}

function renderCaption() {
  const { mode } = getSettings();
  const area = hovered ?? focused;
  const state =
    area &&
    (mode === "select"
      ? isSelected(selected, area)
        ? "selected"
        : undefined
      : getPaint(painted, area));

  find("#name").textContent = area ? muscleLabel(area) : "";
  find("#details").textContent = String(state ?? `${click} to ${mode}`);
}

function resetCopyButton() {
  clearTimeout(copiedTimer);
  copyButton.textContent = "copy";
}

find("#canvas").append(figure);

figure.addEventListener("muscle-enter", (event) => {
  hovered = (event as CustomEvent<MuscleTarget>).detail.key;
  renderCaption();
});
figure.addEventListener("muscle-leave", () => {
  // Touch screens leave as soon as the finger lifts, which would hide the name again.
  if (canHover) {
    hovered = undefined;
    renderCaption();
  }
});
// The library has no event for keyboard focus, so rebuild the key from the focused muscle.
figure.shadowRoot!.addEventListener("focusin", (event) => {
  const element = event.target as Element;

  if (element.matches(":focus-visible")) {
    const { groupBy } = getSettings();
    const [muscle, ...details] = element.querySelector("path")!.dataset.muscle!.split(".");
    const kept = details.filter((detail) =>
      groupBy.includes(detail === "left" || detail === "right" ? "side" : "part"),
    );

    hovered = undefined;
    focused = [muscle, ...kept].join(".") as MuscleKey;
    renderCaption();
  }
});
figure.shadowRoot!.addEventListener("focusout", () => {
  focused = undefined;
  renderCaption();
});
figure.addEventListener("muscle-press", (event) => {
  const { key } = (event as CustomEvent<MuscleTarget>).detail;
  const { mode, brush } = getSettings();

  if (mode === "paint") {
    painted = applyPaint(painted, key, brush === "custom" ? customColour.value : Number(brush));
    render();
  }
});
figure.addEventListener("selected-change", (event) => {
  selected = (event as CustomEvent<MuscleKey[]>).detail;
  render();
});

form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("change", (event) => {
  if ((event.target as HTMLInputElement).type === "radio") {
    hovered = undefined;
    render();
  }
});

customColour.addEventListener("click", () => {
  find<HTMLInputElement>("[name=brush][value=custom]").checked = true;
});

find("#theme").addEventListener("input", () => {
  const [muscleColor, bodyColor, selectedColor, ...scale] = themeInputs.map((input) => input.value);

  theme = { muscleColor, bodyColor, selectedColor, scale } as Theme;
  render();
});
find("#reset").addEventListener("click", () => {
  theme = DEFAULT_THEME;
  render();
});
find("#clear").addEventListener("click", () => {
  if (getSettings().mode === "select") {
    selected = [];
  } else {
    painted = {};
  }

  render();
});

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(code.textContent!);
    resetCopyButton();
    copyButton.textContent = "copied";
    copiedTimer = window.setTimeout(resetCopyButton, 1500);
  } catch {
    // Without clipboard access, select the code so that it can be copied by hand.
    getSelection()?.selectAllChildren(code);
  }
});

initThemeToggle();
render();
