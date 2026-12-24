<h1 align="center">ecorche</h1>

<p align="center">Interactive muscle figures as SVG, for every JavaScript framework.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/ecorche"><img alt="npm version" src="https://img.shields.io/npm/v/ecorche?labelColor=171717&color=ff6a39"></a>
  <a href="https://github.com/LucaWahlen/ecorche/actions/workflows/ci.yml"><img alt="CI status" src="https://img.shields.io/github/actions/workflow/status/LucaWahlen/ecorche/ci.yml?branch=main&label=ci&labelColor=171717&color=ff6a39"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-ff6a39?labelColor=171717"></a>
</p>

<p align="center">
  <img alt="Male and female muscle figures, front and back" src="https://raw.githubusercontent.com/LucaWahlen/ecorche/main/docs/media/hero.svg" width="840">
</p>

<p align="center">
  <a href="https://lucawahlen.github.io/ecorche/">Playground</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#muscles">Muscles</a> ·
  <a href="#options">Options</a>
</p>

```bash
npm install ecorche
```

## Usage

**React**

```tsx
import { female } from "ecorche";
import { Figure } from "ecorche/react";

<Figure body={female} muscles={{ chest: 0.9, "quads.outer": "#ff6a39" }} />;
```

**Everything else** uses the web component.

```html
<script type="module">
  import "ecorche/element";
</script>

<ecorche-figure
  body="female"
  selectable="multiple"
  selected="chest abs"
></ecorche-figure>
```

<details>
<summary>Vue</summary>

```vue
<script setup>
import "ecorche/element";
</script>

<template>
  <ecorche-figure
    body="female"
    :muscles="{ chest: 0.9 }"
    @muscle-press="console.log($event.detail.key)"
  />
</template>
```

Tell Vue in `vite.config.js` that the tag is not a Vue component:

```js
vue({
  template: {
    compilerOptions: { isCustomElement: (tag) => tag === "ecorche-figure" },
  },
});
```

</details>

<details>
<summary>Svelte</summary>

```svelte
<script>
  import "ecorche/element";
</script>

<ecorche-figure
  body="female"
  muscles={{ chest: 0.9 }}
  onmuscle-press={(event) => console.log(event.detail.key)}
></ecorche-figure>
```

</details>

<details>
<summary>React Native</summary>

```bash
npm install ecorche react-native-svg
```

```tsx
import { male } from "ecorche";
import { Figure } from "ecorche/native";

<Figure body={male} view="front" height={400} selectable="single" />;
```

</details>

<details>
<summary>Without a bundler</summary>

```html
<script type="module">
  import "https://esm.sh/ecorche/element";
</script>

<ecorche-figure muscles='{ "chest": 0.9 }'></ecorche-figure>
```

</details>

<details>
<summary>On a server</summary>

```ts
import { male, toSVG } from "ecorche";

const svg = toSVG({ body: male, muscles: { chest: 0.9 } });
```

</details>

## Selection

<p align="center">
  <img alt="Clicking muscles, sides and parts to select them" src="https://raw.githubusercontent.com/LucaWahlen/ecorche/main/docs/media/select.svg" width="440">
</p>

```tsx
<Figure
  body={male}
  selectable="multiple"
  groupBy="part.side"
  onSelectedChange={console.log}
/>
```

`groupBy` decides what one click selects: `muscle`, `side`, `part` or `part.side`. The figure keeps
track of the selection itself, unless you pass `selected`.

## Heatmap

<p align="center">
  <img alt="Muscles changing colour over a training week" src="https://raw.githubusercontent.com/LucaWahlen/ecorche/main/docs/media/heatmap.svg" width="440">
</p>

```tsx
<Figure
  body={female}
  muscles={{ glutes: 1, hamstrings: 0.7 }}
  scale={["#ffd7c7", "#c83e14"]}
/>
```

Numbers from 0 to 1 become colours on the `scale`.

## Muscles

`neck` `traps` `frontDelts` `sideDelts` `rearDelts` `rotatorCuffs` `chest` `lats` `lowerBack` `abs`
`obliques` `biceps` `triceps` `forearms` `glutes` `abductors` `adductors` `quads` `hamstrings`
`shins` `calves`

| Key                | Works for                                             |
| ------------------ | ----------------------------------------------------- |
| `quads.left`       | Every muscle, `left` or `right`                       |
| `abs.upper`        | `abs`, `obliques`, `calves`, `upper` or `lower`       |
| `quads.outer`      | `quads`, `hamstrings`, `forearms`, `outer` or `inner` |
| `quads.outer.left` | Every muscle with parts                               |

The most specific key wins. Left and right are the sides of the body, so they are mirrored in the
front view.

## Options

| Option            | Value                                          | Default              |
| ----------------- | ---------------------------------------------- | -------------------- |
| `body`            | `male` or `female`                             |                      |
| `view`            | `front`, `back` or `both`                      | `both`               |
| `muscles`         | Colour, 0 to 1 or `{ color, opacity }` per key |                      |
| `scale`           | Hex colours                                    | Light to dark orange |
| `selectable`      | `single` or `multiple`                         |                      |
| `selected`        | Selected keys                                  |                      |
| `defaultSelected` | Initially selected keys, only in React         |                      |
| `groupBy`         | `muscle`, `side`, `part` or `part.side`        | `muscle`             |
| `muscleColor`     | Colour                                         | `#c8c8c8`            |
| `bodyColor`       | Colour                                         | `#585858`            |
| `selectedColor`   | Colour                                         | `#ff6a39`            |
| `label`           | Name for screen readers                        | `Muscle figure`      |
| `labelFor`        | Function that names a key, to translate it     | English              |

| Event in React     | In the web component | Receives                              |
| ------------------ | -------------------- | ------------------------------------- |
| `onMusclePress`    | `muscle-press`       | `{ key, muscle, part?, side?, view }` |
| `onMuscleEnter`    | `muscle-enter`       | The same, not in React Native         |
| `onMuscleLeave`    | `muscle-leave`       | The same, not in React Native         |
| `onSelectedChange` | `selected-change`    | All selected keys                     |

<details>
<summary>Differences in the web component</summary>

- `body` is the text `male` or `female`, and `male` is the default.
- Attributes use kebab case, such as `group-by`. `muscles` and `scale` take JSON, and `selected` takes
  keys separated by spaces.
- Events carry their data in `event.detail`.
- `interactive` makes muscles focusable when they are not selectable.
- Assign a new object to update `muscles`. Changes inside the old one are not noticed.

</details>

## Styling

```css
ecorche-figure {
  --ecorche-muscle: #a3a3a3;
  --ecorche-body: #171717;
  --ecorche-selected: #ff6a39;
  --ecorche-focus: #3b82f6;
}

ecorche-figure::part(quads left) {
  fill: tomato;
}
```

The variables also work in React.

## License

[MIT](LICENSE), including the artwork.
