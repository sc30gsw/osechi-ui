# Direction

`DirectionProvider` wraps the playground below `OsechiProvider`, and the `Direction` section reads it with `createDirection`: a toggle switches the page between `ltr` and `rtl`, which the provider writes on `<html>` as `dir`, and every section mirrors.

## Sub-features

- `Right to left` (off at the start, `aria-pressed`): `toggleDirection` writes `rtl` on `<html>`, and off writes `ltr`; `direction-shown` says the direction the provider holds.
- A `Button` whose `direction-start` and `direction-end` sections swap sides with the direction, and a `TextInput` whose left section moves to the right under `rtl`.
- The provider follows a `dir` that anything else writes on `<html>`, while it is `ltr` or `rtl`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Direction` section below `Colour scheme`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

Both drives isolate the section with `focusOn` and caption each check with `caption`, as `features/README.md` asks.

- **Toggle.** `apps/playground/tests/direction.e2e.ts` drives "the toggle writes rtl on <html>, the page mirrors, and the toggle again brings ltr back": it reads `<html>` with no `dir`, `ltr` and `Start` left of `End`, presses the toggle and reads `dir="rtl"`, `rtl`, `aria-pressed="true"` and `Start` right of `End`, and presses it again for `ltr`.
- **Following the page.** `apps/playground/tests/direction.e2e.ts` drives "the provider follows a dir the page writes on <html>": it writes `dir` on `<html>` from the page and reads that the section follows.

## Gotchas

- The server renders `ltr` and writes no `dir` on `<html>`; the provider reads `<html>` only after hydration, so the drives wait for it.
- The toggle mirrors the whole page, so a drive that reads another section's layout opens a fresh page rather than following this one.
- `verify-component-spec` holds the provider's contracts, `verify-formal-direction` its behaviour over time, and `packages/core/tests/direction.browser.test.tsx` and `packages/core/tests/direction-mirror.browser.test.tsx` the rest of its behaviour and the mirroring of each component in Chromium, Firefox and WebKit; this drive proves them live on the hydrated playground page.
