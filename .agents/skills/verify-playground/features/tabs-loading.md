# Tabs that load

A user presses `Add notes and reload`, which adds the tab `Notes` with its panel and, a microtask later, starts an 8 second load in the panel `Members`. The user can change tabs while the load runs.

## Sub-features

- `tabs-loading-press` selects a tab at once on a press while the load runs.
- `tabs-loading-key` selects the added tab at once on an arrow key while the load runs.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Tabs that load` section.
- Press `Add notes and reload`, then press `Plan`, then the right arrow key.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

`apps/playground/tests/tabs-loading.e2e.ts` isolates the section with `focusOn` and captions each state before and after, as `features/README.md` asks.

- **Change tabs during the load.** `tabs-loading.e2e.ts` drives "a press and an arrow key each select their tab at once while the load runs".

## Gotchas

- When an app adds the tab and starts the load in one update, with no microtask between them, a press waits for the load. This section does not show that case.
