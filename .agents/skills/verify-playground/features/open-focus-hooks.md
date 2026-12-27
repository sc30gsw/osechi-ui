# Open and focus hooks

The `Open and focus hooks` section shows one example for each hook of `@osechi/primitives` that opens a panel, moves focus or follows a press outside or the pointer. The same examples are the stories under `Hooks/Open and focus` in Storybook.

## Sub-features

- `open-focus-hooks-collapse`: `createCollapse`, a panel that opens to the height of its content, its state, a slower move and a count of finished moves.
- `open-focus-hooks-horizontal-collapse`: `createHorizontalCollapse`, a panel that opens to the width of its content, and the box of a closed one.
- `open-focus-hooks-click-outside`: `createClickOutside`, a group that closes on a press outside it and its button, in a frame too, on focus that leaves when asked, and not at all when it stops listening.
- `open-focus-hooks-focus-trap`: `createFocusTrap`, a form that takes focus at its first field or at a chosen one and keeps Tab until it lets go.
- `open-focus-hooks-focus-return`: `createFocusReturn`, a note that gives focus back to the button that opened it, at the close or when asked.
- `open-focus-hooks-hover`: `createHover`, a card that tells while the pointer is over it.

## How to get to it (user POV)

- Read the section under the heading `Open and focus hooks` on the playground root page `/`. Each example is a group named after its hook.
- Open `Hooks/Open and focus` in Storybook and pick a hook.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

Each drive isolates the section with `focusOn`, finds its example by the hook's name, and captions the state before and after.

- **createCollapse.** `apps/playground/tests/open-focus-hooks.e2e.ts` drives "createCollapse opens a panel to the height of its content, tells its state and counts each finished move".
- **createHorizontalCollapse.** `apps/playground/tests/open-focus-hooks.e2e.ts` drives "createHorizontalCollapse opens a panel to the width of its content and can keep the box of a closed one".
- **createClickOutside.** `apps/playground/tests/open-focus-hooks.e2e.ts` drives "createClickOutside closes on a press outside, in a frame too, not on one inside, and on focus that leaves when asked".
- **createFocusTrap.** `apps/playground/tests/open-focus-hooks.e2e.ts` drives "createFocusTrap moves focus into a form, keeps Tab there and lets it go".
- **createFocusReturn.** `apps/playground/tests/open-focus-hooks.e2e.ts` drives "createFocusReturn gives focus back to the button that opened a note, at the close or when asked".
- **createHover.** `apps/playground/tests/open-focus-hooks.e2e.ts` drives "createHover tells while the pointer is over a card".

## Gotchas

- The stories have no play function. This drive is what presses the buttons, and the story run holds the first render, accessibility and Solid's diagnostics.
- `createFocusReturn` looks at which element had focus before the note opened. WebKit gives a button no focus on a click, so the drive opens the note with the keyboard.
- `verify-formal-click-outside` and `verify-formal-focus` hold every order of events for their hooks. This drive proves that a user can reach each one.
