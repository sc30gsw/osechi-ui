# Button in a form and in a group

A `Button` inside a form submits it only with `type="submit"`, also when `renderRoot` returns the element. A `Button.GroupSection` stands between the buttons of a `Button.Group` at their height, for a compact size too.

## Sub-features

- `button-returned-in-a-form`: a button that `renderRoot` returns leaves the form unsubmitted.
- `button-compact-group-section`: a compact `Button.GroupSection` has the height of the compact buttons beside it.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the section with the `Submits` form and the `Compact counter` group.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Returned button and submit button.** Click `Returned button`, then `Submit`, and read the count of submits. It stays 0, then reads 1. `apps/playground/tests/button-form-and-group.e2e.ts` drives "a button that renderRoot returns does not submit its form, and one with type submit does".

- **Compact group.** Read the heights of the two buttons and the section of `Compact counter`. Each is 40px. `apps/playground/tests/button-form-and-group.e2e.ts` drives "a compact Button.GroupSection is as high as the compact Buttons beside it".

## Gotchas

- `verify-component-spec` holds every size, prop and variable of `Button`, `Button.Group` and `Button.GroupSection`; this drive proves two of them live on the hydrated page.
- `verify-formal-button-states` holds the loading, disabled, focus and click states.
