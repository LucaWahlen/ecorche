// Turns the editable artwork in artwork/*.svg into the TypeScript data in src/figures/*.ts.
import { readFile, writeFile } from "node:fs/promises";
import { optimize } from "svgo";

const root = new URL("../", import.meta.url);

function readAttributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
}

function readView(svg, view) {
  const group = svg.match(new RegExp(`<g id="${view}">([\\s\\S]*?)</g>`))[1];
  const paths = [...group.matchAll(/<path\b[^>]*>/g)].map((m) => readAttributes(m[0]));

  return {
    silhouette: paths.find((path) => path.id === `${view}-body`).d,
    shapes: paths
      .filter((path) => path["data-muscle"])
      .map((path) => ({
        muscle: path["data-muscle"],
        part: path["data-part"],
        side: path["data-side"],
        d: path.d,
      })),
  };
}

for (const name of ["male", "female"]) {
  const source = await readFile(new URL(`artwork/${name}.svg`, root), "utf8");
  const { data } = optimize(source, {
    plugins: [{ name: "convertPathData", params: { floatPrecision: 1 } }],
  });
  const body = { front: readView(data, "front"), back: readView(data, "back") };

  await writeFile(
    new URL(`src/figures/${name}.ts`, root),
    `// Generated from artwork/${name}.svg by "npm run figures". Do not edit.\n` +
      `import type { Body } from "../types.js";\n\n` +
      `export const ${name}: Body = ${JSON.stringify(body, null, 1)};\n`,
  );
}
