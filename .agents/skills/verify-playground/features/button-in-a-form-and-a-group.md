# Button in a form and in a group

A `Button` inside a form submits it only with `type="submit"`, also when `renderRoot` returns the element. A `Button.GroupSection` stands between the buttons of a `Button.Group` at their height, for a compact size too.

## Sub-features

- `button-returned-in-a-form`: a button that `renderRoot` returns leaves the form unsubmitted.
- `button-compact-group-section`: a compact `Button.GroupSection` has the height of the compact buttons beside it.
- `button-group-section-border`: `--section-bd` gives a `Button.GroupSection` its whole border, and the group keeps the width of the borders it shares.
- `button-loading-sections`: a loading `Button` hides its sections and its label behind one loader.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the section with the `Submits` form and the `Compact counter` group.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Returned button and submit button.** Click `Returned button`, then `Submit`, and read the count of submits. It stays 0, then reads 1. `apps/playground/tests/button-form-and-group.e2e.ts` drives "a button that renderRoot returns does not submit its form, and one with type submit does".

- **Compact group.** Read the heights of the two buttons and the section of `Compact counter`. Each is 40px. `apps/playground/tests/button-form-and-group.e2e.ts` drives "a compact Button.GroupSection is as high as the compact Buttons beside it".

- **Border of a section.** Read the border of the `42` in `Dashed counter`, whose `--section-bd` is `4px dashed red`. Its top border is 4px, dashed and red, and its left one 1px wide. `apps/playground/tests/button-form-and-group.e2e.ts` drives "--section-bd gives a Button.GroupSection its whole border, and the group keeps the seams".

- **Loading with sections.** Click `Toggle loading` and read the opacity of what `Stateful action` holds. It goes from 1 to 0 while one loader shows, and a second click brings it back. `apps/playground/tests/button-loading.e2e.ts` drives "loading hides the sections and the label behind one loader, and its end brings them back".

## Gotchas

- `verify-component-spec` holds every size, prop and variable of `Button`, `Button.Group` and `Button.GroupSection`; this drive proves three of them live on the hydrated page.
- `verify-formal-button-states` holds the loading, disabled, focus and click states.
