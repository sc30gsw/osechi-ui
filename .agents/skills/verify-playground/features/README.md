# Playground verification map

This directory is the maintained source for verifying what a user and a consumer's code meet in the playground. Read this map before you drive, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch and teardown follow `Launch` in `../SKILL.md`. A `vp test` run builds the packages and starts the production server on a port the system gives.
- Run `Doctor` in `../SKILL.md` first, and again after any failed drive.
- Never drive a server that this run did not start.

## A change to any of these reaches this map

- `apps/playground`
- `apps/stylex-consumer`
- `e2e.config.ts`
- `e2e.agents.config.ts`
- `e2e.dev.config.ts`
- `e2e.stylex.config.ts`
- `packages/animated/src`
- `packages/carousel/src`
- `packages/colors-generator/src`
- `packages/core/build-pipeline.ts`
- `packages/core/src`
- `packages/data-grid/src`
- `packages/dates/src`
- `packages/form/src`
- `packages/modals/src`
- `packages/primitives/src`
- `scripts/app-server.ts`
- `tests/support`

Step 3 of `open-pull-request` reads this list.

## Driving conventions

- Find elements by role and accessible name first.
- Open a page only through `opened`, or in an e2e test through the `hydrated` fixture.
- Read the names a test shares with a section from its setups module.
- Compare values, never pixels.
- A drive that is recorded as evidence verifies one component at a time: `focusOn` hides the rest of the page and names the component, each feature is switched off and then on, `caption` says before and after what the viewer should see change, and each side is asserted. `apps/playground/tests/overlay.e2e.ts` is the model.
- Merge the files of the features you drive into one `vp test` run, so that one server serves them all, and the e2e files into one `vp run e2e run`.

## Proof and skip reporting

- A feature is driven when each of its sub-features maps to a test that passed in each installed engine.
- Record the report's path and the files you ran with the outcome.
- An engine that is not installed is `verified-unreachable`, with `vp exec playwright install --with-deps <engine>` as its prerequisite.
- Do not report a skipped entry point as verified through a different path.

## Noted apps

- The library installed from its tarball outside the workspace, which `tests/tarball-consumer.test.ts` checks. No feature here drives it.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph that describes what the user sees. Then come exactly four H2 sections in this order:

1. `Sub-features` lists short IDs, with one line for each behaviour.
2. `How to get to it (user POV)` lists every way a user reaches the feature.
3. `Driving it with the playground's tests` starts with `Preconditions:`, then pairs each user action with the test file that drives it and the result a user sees.
4. `Gotchas` lists traps that can waste or invalidate a run, and what the drive leaves out.

## Features

Each other file in this folder is one feature, and this map keeps no list of them. `grep -m1 --exclude=README.md '^# ' .agents/skills/verify-playground/features/*.md` prints the title of each.
