# Core hooks

The `Core hooks` section shows one small use of each hook of `@osechi/core` that no component's section shows: `createMatches` sets the columns of a grid by the width of the viewport, `createDelayedHover` opens and closes the hours beside a button, and `createHovered` marks the hovered dish of a list.

## Sub-features

- `createMatches`: 1 column below `sm`, 2 from `sm`, 3 from `1000px`, a width of its own, and 4 from `lg`, shown by `core-hooks-columns`.
- `createDelayedHover`: the hours open 500 ms after the pointer or focus comes to the button and close 1000 ms after it goes, and at once with the checkbox off.
- `createHovered`: `core-hooks-hovered` says the index of the hovered dish, and `-1` when none is.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Core hooks` section, the last on the page.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

Each drive isolates the section with `focusOn` and captions each check with `caption`, as `features/README.md` asks.

- **Resize.** `apps/playground/tests/core-hooks.e2e.ts` drives "createMatches gives the value of the width the viewport has, and follows a resize both ways": it resizes the viewport to 1280, 1000, 900, 500 and 1280 px and reads 4, 3, 2, 1 and 4 columns.
- **Hover with delays.** `apps/playground/tests/core-hooks.e2e.ts` drives "createDelayedHover opens and closes after the delays, keeps the content open when the pointer comes back, and acts at once without delays": it moves the pointer onto the button and off it, with the delays on and then off.
- **Hovered item.** `apps/playground/tests/core-hooks.e2e.ts` drives "createHovered holds the index of the hovered item, and -1 once the pointer leaves the list": it hovers two dishes and leaves the list.

## Gotchas

- The server renders 1 column, the `base`, and the page takes the viewport's value only after hydration, so the drive polls.
- `verify-component-spec` holds the hooks' contracts and `verify-formal-delayed-hover` the order of the calls of `createDelayedHover`; this drive proves them live on the hydrated playground page.
