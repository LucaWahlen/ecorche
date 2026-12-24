import type { FigureElementProperties } from "../src/element.js";

export type Framework = "react" | "vue" | "html";

/** What the figure shows, without anything that equals a default. */
export type SnippetOptions = Omit<FigureElementProperties, "label" | "labelFor" | "interactive">;

/** Longer lines would scroll in the code block. */
const MAX_WIDTH = 46;
const MAX_LIST_WIDTH = 28;

const indent = (text: string) => text.replace(/^(?=.)/gm, "  ");

const toKebabCase = (name: string) =>
  name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

function toSource(value: unknown): string {
  if (Array.isArray(value)) {
    const items = value.map((item) => JSON.stringify(item));
    const line = `[${items.join(", ")}]`;

    return line.length <= MAX_LIST_WIDTH ? line : `[\n${indent(items.join(",\n"))},\n]`;
  }

  const entries = Object.entries(value as object).map(
    ([key, item]) => `  ${/^\w+$/.test(key) ? key : `"${key}"`}: ${JSON.stringify(item)},`,
  );

  return `{\n${entries.join("\n")}\n}`;
}

function toTag(name: string, attributes: string[], end: string) {
  const line = `<${[name, ...attributes].join(" ")}${end}`;

  if (line.length <= MAX_WIDTH && !line.includes("\n")) {
    return line;
  }

  return `<${name}\n${indent(attributes.join("\n"))}\n${end.trim()}`;
}

function createReact({ body = "male", ...options }: SnippetOptions) {
  const attributes = Object.entries(options).map(([name, value]) => {
    const attribute = name === "selected" ? "defaultSelected" : name;

    return typeof value === "string"
      ? `${attribute}="${value}"`
      : `${attribute}={${toSource(value)}}`;
  });

  return `import { ${body} } from "ecorche";
import { Figure } from "ecorche/react";

${toTag("Figure", [`body={${body}}`, ...attributes], " />")}`;
}

function createVue({ selected = [], ...options }: SnippetOptions) {
  const imports = ['import "ecorche/element";'];
  const constants: string[] = [];
  const attributes: string[] = [];

  for (const [name, value] of Object.entries(options)) {
    if (typeof value === "string") {
      attributes.push(`${toKebabCase(name)}="${value}"`);
    } else {
      constants.push(`const ${name} = ${toSource(value)};`);
      attributes.push(`:${name}="${name}"`);
    }
  }

  if (options.selectable) {
    imports.unshift('import { ref } from "vue";');
    constants.push(`const selected = ref(${toSource(selected)});`);
    attributes.push(':selected="selected"', '@selected-change="selected = $event.detail"');
  }

  const script = [imports.join("\n"), ...constants].join("\n\n");

  return `<script setup>
${script}
</script>

<template>
${indent(toTag("ecorche-figure", attributes, " />"))}
</template>`;
}

function createHtml(options: SnippetOptions) {
  const attributes = Object.entries(options).map(([name, value]) => {
    const attribute = toKebabCase(name);

    if (typeof value === "string") {
      return `${attribute}="${value}"`;
    }

    return name === "selected"
      ? `${attribute}="${(value as string[]).join(" ")}"`
      : `${attribute}='${JSON.stringify(value, null, 2)}'`;
  });

  return `<script type="module">
  import "https://esm.sh/ecorche/element";
</script>

${toTag("ecorche-figure", attributes, "></ecorche-figure>")}`;
}

const CREATORS = { react: createReact, vue: createVue, html: createHtml };

export function createSnippet(framework: Framework, options: SnippetOptions): string {
  return CREATORS[framework](options);
}
