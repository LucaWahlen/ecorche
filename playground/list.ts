import { type MuscleKey, muscleLabel } from "../src/index.js";
import { parsePaint } from "./colours.js";
import type { Paint } from "./paint.js";

export interface Item {
  key: MuscleKey;
  /** Selected muscles have none and show their key instead. */
  paint?: Paint;
  colour?: string;
}

interface Actions {
  change: (key: MuscleKey, paint: Paint) => void;
  remove: (key: MuscleKey) => void;
  highlight: (key: MuscleKey | undefined) => void;
}

const list = document.querySelector<HTMLUListElement>("#list")!;
const template = document.querySelector<HTMLTemplateElement>("#row")!;

export function createList({ change, remove, highlight }: Actions) {
  const rows = new Map<MuscleKey, ReturnType<typeof createRow>>();

  function createRow(key: MuscleKey) {
    const element = template.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
    const find = <E extends HTMLElement>(selector: string) => element.querySelector<E>(selector)!;
    const label = muscleLabel(key);
    const removeButton = find(".remove");
    const text = find<HTMLInputElement>(".text");
    const swatch = find<HTMLInputElement>(".swatch");
    let current: Item = { key };

    find(".label").textContent = label;
    find(".key").textContent = key;
    removeButton.setAttribute("aria-label", `Remove ${label}`);
    text.setAttribute("aria-label", `${label}, 0 to 1 or a hex colour`);
    swatch.setAttribute("aria-label", `${label} colour`);

    text.addEventListener("change", () => {
      const paint = parsePaint(text.value);

      if (paint === undefined) {
        update(current);
      } else {
        change(key, paint);
      }
    });
    swatch.addEventListener("input", () => change(key, swatch.value));
    removeButton.addEventListener("click", () => {
      const neighbour = element.nextElementSibling ?? element.previousElementSibling;

      highlight(undefined);
      remove(key);
      (neighbour ?? document).querySelector<HTMLElement>(".remove, #clear")?.focus();
    });

    element.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") {
        highlight(key);
      }
    });
    element.addEventListener("pointerleave", () => highlight(undefined));
    element.addEventListener("focusin", (event) => {
      if ((event.target as Element).matches(":focus-visible")) {
        highlight(key);
      }
    });
    element.addEventListener("focusout", () => highlight(undefined));

    function update(item: Item) {
      const isPainted = item.paint !== undefined;

      current = item;
      find(".key").hidden = isPainted;
      text.hidden = !isPainted;
      swatch.hidden = !isPainted;

      if (isPainted) {
        text.value = String(item.paint);
        swatch.value = item.colour!;
      }
    }

    return { element, update };
  }

  return function render(items: Item[]) {
    const keys = new Set(items.map((item) => item.key));

    for (const [key, row] of rows) {
      if (!keys.has(key)) {
        row.element.remove();
        rows.delete(key);
      }
    }

    items.forEach((item, index) => {
      const row = rows.get(item.key) ?? createRow(item.key);

      rows.set(item.key, row);
      row.update(item);

      // Moving a row would close its colour picker, so only touch rows that are out of place.
      if (list.children[index] !== row.element) {
        list.insertBefore(row.element, list.children[index] ?? null);
      }
    });
  };
}
