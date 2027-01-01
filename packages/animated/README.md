# @osechi/animated

Components that move as part of what they do, for Osechi UI, for Solid 2.0.

## Quickstart

From the repository root, with the Vite+ CLI (`vp`). Without a global `vp`, put `pnpm exec` in front of each command.

```bash
vp install
vp run -r build
```

## Styles and peers

A component needs a build with the Solid plugin and two stylesheets, in either order. The first holds the tokens that the second reads.

```ts
import "@osechi/core/styles.css";
import "@osechi/animated/styles.css";
```

## Components

The package exports each component below with its props type, such as `ColorSchemeToggleProps`.

- `ColorSchemeToggle`, with `ColorSchemeToggleProps`
