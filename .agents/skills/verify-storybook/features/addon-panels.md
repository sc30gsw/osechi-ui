# Addon panels

A reader opens a story's Interactions panel to see its play function pass, and its Accessibility panel to see that axe found no violation.

## Sub-features

- `panel-interactions` shows the picked story's play function passing in the `Interactions` panel.
- `panel-accessibility` shows 0 violations and at least 1 pass in the `Accessibility` panel.

## How to get to it (user POV)

- Pick a story with a play function in the sidebar.
- Open the `Interactions` tab, then the `Accessibility` tab.

## Driving it with the interface test

Preconditions:

- The Doctor in `../SKILL.md` passes.
- A story of the index has a play function.

- **Interactions.** Open the panel for the picked story. `apps/storybook/tests/storybook-interface.test.ts` drives "a story picked in the sidebar renders in the preview, and its play function passes in the interactions panel".
- **Accessibility.** Open the panel for the same story. `apps/storybook/tests/storybook-interface.test.ts` drives "the accessibility panel opens and reports no violation of the story picked in the sidebar".

## Gotchas

- The panels can take up to 60 s.
- The panels show one story. `verify-story-contract` holds every story to the play and accessibility gates.
