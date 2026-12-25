# IconButton

An `IconButton` is a square button that shows one icon and takes its name from `aria-label`. It takes the variants, `loading` and `disabled` of `Button`, and `IconButton.Group` joins several of them, with an `IconButton.GroupSection` for a text between them.

## Sub-features

- `ib-click`: a click on an enabled button reaches `onClick`, and one on a disabled button does not.
- `ib-loading`: `loading` puts the loader over the icon, keeps the button's size and focus, and stops `onClick`.
- `ib-size`: a key such as `sm` and its `input-sm` twin both give a square as high as the `Button` and the `Input` of that size.
- `ib-group`: the group joins its buttons and its section, two neighbours sharing one 1px border.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `IconButton` section above `CloseButton`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Enabled and disabled clicks.** Click the first button and read the count, then click the disabled one, which has the same handler, and read the same count. `apps/playground/tests/icon-button.e2e.ts` drives "a click on an enabled IconButton counts, and a click on a disabled one does not".

- **Loading.** Press "Toggle loading", compare the first button's size with the one before, focus it and press Enter, and read the count, which stays. End the loading, press Enter again and read the count, which rises. `apps/playground/tests/icon-button.e2e.ts` drives "a loading IconButton shows its loader over its icon, keeps its size and its focus, and calls no onClick".

- **Sizes.** In the row of each size, read the height of the `Input`, of the `Button`, and the width and height of both icon buttons. The four heights are equal, and each icon button is as wide as it is high. `apps/playground/tests/icon-button.e2e.ts` drives "each size is square and as high as the Input and the Button of that size".

- **Group.** Read where each child of the "Guests" group starts and ends, then click plus once and minus twice and read the section. `apps/playground/tests/icon-button.e2e.ts` drives "an IconButton.Group joins its buttons and its section, and a click on either side changes the section".

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold every prop, `--ai-*` variable, variant and state of `IconButton`; this drive proves them live on the hydrated playground page.
