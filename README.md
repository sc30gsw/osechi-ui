# Osechi UI

> v1.0.0 is in development.

[日本語](README.ja.md)

**UI is 90% behavior.**

Osechi UI is a component library for Solid 2.0.

Osechi is traditional Japanese New Year food. Every dish has a meaning. Sea bream, or tai, stands for joy, because its name is part of medetai, "joyful". Lotus root stands for a clear view ahead, because you can see through its holes. The dishes are packed in a jubako, a box with dividers and stacked tiers.

This way of thinking inspired us. Give each part a meaning, keep it in its own place, and put everything in one box. We believe a UI should be made the same way.

- **First tier: every dish has a meaning.** We define each component's behavior in a specification first, then check it in real browsers.
- **Second tier: dividers keep the dishes apart.** Osechi UI's styles do not change the look of the other elements you made. Your CSS can override the look of its components.
- **Third tier: one box holds it all.** Learn how to use one component, and you can use the others the same way. You can change the colors of the whole app, or a single icon inside a component.
- **Fourth tier: people and AI use the same chopsticks.** We make components that both people and AI can read and build with. An AI inside your app can also operate them.

Read the [full philosophy](PHILOSOPHY.md) for the details.

## Usage

Osechi UI works in an app that uses Solid 2.0 and Solid's Vite plugin (`@solidjs/vite-plugin`). Import the styles once, and put `OsechiProvider` around your app.

```tsx
import "@osechi/core/styles.css";
import { Button, OsechiProvider } from "@osechi/core";

export function App() {
  return (
    <OsechiProvider>
      <Button onClick={() => console.log("saved")}>Save</Button>
    </OsechiProvider>
  );
}
```

### Tailwind CSS

In a Tailwind CSS v4 app, import `tailwind.css` in place of `styles.css`. Tailwind CSS classes then override the library's styles.

```css
@import "tailwindcss";
@import "@osechi/core/tailwind.css";
```

### When your own CSS is in `@layer`

CSS outside `@layer` overrides the library's styles with no extra setup. If you put your CSS in a layer, set the order at the top of your CSS, with your layer after `osechi`.

```css
@layer ui-sdk, osechi, app;
```

## Packages

| Package                                                 | What it holds                                                                              |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| [`@osechi/core`](packages/core)                         | Components and the theme                                                                   |
| [`@osechi/primitives`](packages/primitives)             | Functions for state and behavior that the components build on. You can also use them alone |
| [`@osechi/form`](packages/form)                         | Form state and validation                                                                  |
| [`@osechi/dates`](packages/dates)                       | Date and time components                                                                   |
| [`@osechi/data-grid`](packages/data-grid)               | DataGrid, which shows your data in a table                                                 |
| [`@osechi/modals`](packages/modals)                     | Modals that you open with a function call                                                  |
| [`@osechi/carousel`](packages/carousel)                 | A carousel                                                                                 |
| [`@osechi/dropzone`](packages/dropzone)                 | An area that takes files                                                                   |
| [`@osechi/animated`](packages/animated)                 | Components that move, and device frames                                                    |
| [`@osechi/colors-generator`](packages/colors-generator) | A function that makes the ten shades of a theme color from one color                       |

## Before you use it

- **Your CSS cannot override everything.** The library decides some things, such as where a Popover opens.
- **Some colors miss the contrast target.** Part of the default palette falls below the WCAG AA contrast ratio, for example between text and its background ([list of the colors that miss it](tests/support/contrast-exceptions)).

## Roadmap

The [roadmap](ROADMAP.md) lists the features we plan to add and the progress of each.
