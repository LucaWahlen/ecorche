// Draws the README images into docs/media with the built library. They are animated with CSS only,
// because GitHub and npm show SVGs as images, which cannot run scripts.
import { mkdir, writeFile } from "node:fs/promises";
import { female, male, MUSCLES, toSVG } from "../dist/index.js";

const OUTPUT = new URL("../docs/media/", import.meta.url);
const ACCENT = "#ff6a39";

/** Readable on the light and the dark theme of GitHub. */
const TEXT = "#7d7d7d";

const WEEK = [
  ["Mon", { chest: 1, frontDelts: 0.75, sideDelts: 0.5, triceps: 0.8 }],
  ["Tue", { lats: 1, traps: 0.7, rearDelts: 0.6, biceps: 0.85, forearms: 0.4 }],
  ["Wed", { quads: 1, glutes: 0.8, adductors: 0.5, calves: 0.6 }],
  ["Thu", { abs: 0.9, obliques: 0.7, lowerBack: 0.5 }],
  ["Fri", { chest: 0.7, sideDelts: 1, frontDelts: 0.8, triceps: 0.6 }],
  ["Sat", { hamstrings: 1, glutes: 1, lowerBack: 0.7, abductors: 0.5, calves: 0.8 }],
  ["Sun", {}],
];

/** What the cursor clicks, in the coordinates of the male figure. */
const CLICKS = [
  { key: "chest", x: 318, y: 262 },
  { key: "biceps.left", x: 378, y: 312 },
  { key: "quads.outer", x: 322, y: 570 },
  { key: "lats", x: 805, y: 325 },
  { key: "calves.upper.right", x: 838, y: 745 },
];

const START = { x: 512, y: 640 };

/** Muscles recover day by day, and the week repeats so that the animation loops. */
function loadOn(day) {
  const load = {};

  for (let age = WEEK.length - 1; age >= 0; age--) {
    const [, trained] = WEEK[(day - age + WEEK.length) % WEEK.length];

    for (const [muscle, value] of Object.entries(trained)) {
      load[muscle] = Math.max(load[muscle] ?? 0, value * 0.6 ** age);
    }
  }

  return Object.fromEntries(Object.entries(load).filter(([, value]) => value > 0.15));
}

function innerOf(svg) {
  return svg.replace(/^<svg[^>]*>|<\/svg>$/g, "");
}

function createImage(label, [width, height], styles, content) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">` +
    `<style>text{font:26px system-ui,sans-serif;fill:${TEXT};text-anchor:middle}${styles}` +
    `@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${content}</svg>\n`
  );
}

/** `stops` maps seconds to declarations. */
function animate(selector, name, duration, stops, timing = "ease") {
  const frames = Object.entries(stops)
    .map(([time, style]) => [Number(time), style])
    .sort(([a], [b]) => a - b)
    .map(([time, style]) => `${+((time / duration) * 100).toFixed(2)}%{${style}}`);

  return (
    `${selector}{animation:${name} ${duration}s ${timing} infinite}` +
    `@keyframes ${name}{${frames.join("")}}`
  );
}

function drawHero() {
  const figures = [
    { body: male, muscles: { chest: 1, frontDelts: 0.67, triceps: 0.67, abs: 0.33 } },
    { body: female, muscles: { glutes: 1, hamstrings: 0.67, quads: 0.67, calves: 0.33 } },
  ];
  const content = figures.map(
    (options, i) => `<g transform="translate(${i * 1020 - 14} -23)">${innerOf(toSVG(options))}</g>`,
  );

  return createImage(
    "Male and female muscle figures, front and back",
    [2017, 952],
    "",
    content.join(""),
  );
}

function drawHeatmap() {
  const secondsPerDay = 1.2;
  const fade = 0.4;
  const duration = WEEK.length * secondsPerDay;
  const days = WEEK.map((_, day) => toSVG({ body: female, muscles: loadOn(day) }));
  const fillOn = (day, muscle) =>
    days[day].match(new RegExp(`data-muscle="${muscle}[."][^>]* fill="([^"]*)"`))[1];

  const colors = Object.keys(MUSCLES).map((muscle) => {
    const stops = { [duration]: `fill:${fillOn(0, muscle)}` };

    WEEK.forEach((_, day) => {
      stops[day * secondsPerDay] = `fill:${fillOn(day, muscle)}`;
      stops[(day + 1) * secondsPerDay - fade] = `fill:${fillOn(day, muscle)}`;
    });

    return animate(`[data-muscle^=${muscle}]`, muscle, duration, stops);
  });
  const active = `fill:${ACCENT}`;
  const quiet = `fill:${TEXT}`;
  const highlight =
    animate(".day", "day", duration, {
      0: active,
      [secondsPerDay - fade]: active,
      [secondsPerDay]: quiet,
      [duration - fade]: quiet,
      [duration]: active,
    }) +
    WEEK.map(
      (_, day) =>
        `.day:nth-of-type(${day + 1}){animation-delay:${day * secondsPerDay - duration}s}`,
    ).join("");
  const labels = WEEK.map(
    ([name], day) => `<text class="day" x="${498 + (day - 3) * 84}" y="1010">${name}</text>`,
  );

  return createImage(
    "Muscles changing colour over a training week",
    [997, 1030],
    colors.join("") + highlight,
    `<g transform="translate(-14 -23)">${innerOf(days[0])}</g>${labels.join("")}`,
  );
}

function drawSelect() {
  const secondsPerClick = 1.5;
  const glide = 0.8;
  const end = CLICKS.length * secondsPerClick;
  const duration = end + 1.8;
  const figure = toSVG({ body: male });
  const idle = `fill:${figure.match(/data-muscle="chest[^>]* fill="([^"]*)"/)[1]}`;
  const at = ({ x, y }, scale = 1) => `transform:translate(${x}px,${y}px) scale(${scale})`;
  const cursor = { 0: at(START), [end + 0.8]: at(CLICKS.at(-1)), [duration]: at(START) };

  const selections = CLICKS.map((click, i) => {
    const time = i * secondsPerClick + glide;
    const name = click.key.replaceAll(".", "-");
    const isExact = /\.(left|right)$/.test(click.key);
    const selected = `fill:${ACCENT}`;

    cursor[time] = at(click);
    cursor[time + 0.1] = at(click, 0.82);
    cursor[time + 0.25] = at(click);
    cursor[(i + 1) * secondsPerClick] = at(click);

    return (
      animate(`[data-muscle${isExact ? "" : "^"}="${click.key}"]`, name, duration, {
        0: idle,
        [time + 0.08]: idle,
        [time + 0.25]: selected,
        [end + 0.8]: selected,
        [end + 1.1]: idle,
        [duration]: idle,
      }) +
      `.${name}{opacity:0}` +
      animate(`.${name}`, `${name}-label`, duration, {
        0: "opacity:0",
        [time + 0.08]: "opacity:0",
        [time + 0.2]: "opacity:1",
        [(i + 1) * secondsPerClick + glide]: "opacity:1",
        [(i + 1) * secondsPerClick + glide + 0.08]: "opacity:0",
        [duration]: "opacity:0",
      })
    );
  });
  const labels = CLICKS.map(
    ({ key }) => `<text class="${key.replaceAll(".", "-")}" x="498" y="1010">${key}</text>`,
  );
  const styles =
    `text{font-family:ui-monospace,Menlo,Consolas,monospace}` +
    `.cursor{fill:#fff;stroke:#171717;stroke-width:1.2;${at(START)}}` +
    selections.join("") +
    animate(".cursor", "cursor", duration, cursor, "ease-in-out");

  return createImage(
    "Clicking muscles, sides and parts to select them",
    [997, 1030],
    styles,
    `<g transform="translate(-14 -23)">${innerOf(figure)}` +
      `<g class="cursor"><path d="M0 0v45l11.5-10.8 7.5 17.5 8.5-3.8-7.5-17h15z"/></g></g>` +
      labels.join(""),
  );
}

await mkdir(OUTPUT, { recursive: true });

for (const [file, svg] of [
  ["hero.svg", drawHero()],
  ["select.svg", drawSelect()],
  ["heatmap.svg", drawHeatmap()],
]) {
  await writeFile(new URL(file, OUTPUT), svg);
  console.log(`${file} ${Math.round(svg.length / 1024)} kB`);
}
