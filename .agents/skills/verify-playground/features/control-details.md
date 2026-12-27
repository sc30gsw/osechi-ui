# Details of the controls

Buttons, marks, pills, a link, a notice and a bar, each with the settings that their own sections do not show.

## Sub-features

- `control-details-looks`: a `Button` that spreads its content, a `Button` and an `IconButton` whose loader changes, a `CloseButton` with an icon of the app's, a `ColorSwatch` with a line, and a `Pill.Group` whose size, gap and pills change. One button squares the corners of the `CloseButton`, a `Toggle`, a `Pill` and a `Card`.
- `control-details-text`: a `Link` that one button each cuts, tightens and balances, an `Alert` named by its `id`, and a `Progress.Root` that is one image, so that its sections are no progress bars.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Details of the controls` section below `Pill`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Looks.** `apps/playground/tests/control-details.e2e.ts` drives "buttons, marks and pills take each setting of their looks".
- **Text.** `apps/playground/tests/control-details.e2e.ts` drives "a link is cut, tightened and balanced, a notice is named by its id, and the parts of a bar that is an image are no progress bars".

## Gotchas

- The third pill gives a size of its own, so it keeps its height when the group grows.
