# Controls

A reader changes a story's args in the Controls panel and sees the preview follow: text typed into a text control, and an option picked from a select that the type checker gives.

## Sub-features

- `controls-text` brings `Saved again`, typed into the `children` control of `button--default`, to the preview.
- `controls-select` brings the last option of the `variant` select to the preview button's `data-variant`.
- `controls-required` keeps the first value of a required text arg in the preview while its field is empty, and brings a value typed after that to the preview, where the component draws it.

## How to get to it (user POV)

- Open the story `button--default` and the `Controls` tab.
- Type into `#control-children`, or pick from `#control-variant`.

## Driving it with the interface test

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Text control.** Type `Saved again` into `children`. `apps/storybook/tests/storybook-interface.e2e.ts` drives "a story's text arg changed through the controls panel reaches the preview".
- **Select.** Pick the last option of `variant`. `apps/storybook/tests/storybook-interface.e2e.ts` drives "a select the type checker gives a prop of the story's component, in the controls panel, reaches the preview".
- **Required text control.** Clear `value` in a story that is not a configurator, then type another. `apps/storybook/tests/storybook-interface.e2e.ts` drives "a required text arg cleared in the controls panel leaves the story as its first value draws it, and a value typed after that reaches the preview, or changes nothing where the component draws no value".

## Gotchas

- A value picked in the panel is scanned by the Accessibility panel and by no gate.
- The controls come from the type checker. `verify-story-contract` holds every control of every prop.
