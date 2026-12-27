# Kbd

A `Kbd` shows the name of a key of the keyboard, such as the keys of a shortcut in a sentence.

## Sub-features

- `kbd-size`: `size` changes the font size of a key, and its height and padding follow.
- `kbd-unstyled`: `unstyled` leaves the browser's own look of a `<kbd>` element.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Kbd` section near the end of the page.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Size and unstyled.** Press `Show the largest size` and read a key's height before and after, then press `Unstyle the keys` and read its corners. `apps/playground/tests/kbd.e2e.ts` drives "grow with their size, and lose their key look when they are unstyled".

## Gotchas

- `verify-component-spec` holds each prop and `verify-visual-spec` the colours in both schemes. This drive proves the keys on the hydrated page.
