# Storybook interface verification map

This directory is the maintained source for verifying the Storybook interface that people read. Read the index before you drive, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch and teardown follow `Launch` in `../SKILL.md`. The interface test builds the static Storybook and serves it on a port the system gives.
- Run `Doctor` in `../SKILL.md` first, and again after any failed drive.

## A change to any of these reaches this map

- `apps/storybook`
- `packages/core/src`
- `packages/primitives/src`
- `scripts/app-server.ts`
- `scripts/story-controls.ts`
- `scripts/component-props.ts`
- `apps/configurator`

Step 3 of `open-pull-request` reads this list.

## Driving conventions

- Find interface elements by Storybook's own ids and by the tab's accessible name.
- Read the story ids from the build's `index.json`.
- Compare values, never pixels.
- Every feature runs in the one test file, so one run drives them all.

## Proof and skip reporting

- A feature is driven when each of its sub-features maps to a test that passed in each installed engine, in both interface blocks.
- Record the report's path with the outcome.
- An engine that is not installed is `verified-unreachable`, with `vp exec playwright install --with-deps <engine>` as its prerequisite.
- Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph that describes what the reader sees. Then come exactly four H2 sections in this order:

1. `Sub-features` lists short IDs, with one line for each behaviour.
2. `How to get to it (user POV)` lists every way a reader reaches the feature.
3. `Driving it with the interface test` starts with `Preconditions:`, then pairs each reader's action with the test that drives it and the result the reader sees.
4. `Gotchas` lists traps that can waste or invalidate a run, and what the drive leaves out.

## Features

- [Browse stories](./browse-stories.md) covers the sidebar, a story picked in it, the idle callbacks and the console.
- [Controls](./controls.md) covers a text arg and a select typed or picked in the Controls panel.
- [Addon panels](./addon-panels.md) covers the Interactions and Accessibility panels for a story.
- [Configurator and docs pages](./configurator.md) covers the configurator story, its one state with the Controls panel, and each component's docs page.
