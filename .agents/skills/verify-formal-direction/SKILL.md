---
name: verify-formal-direction
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/direction-states.ts, the direction a DirectionProvider holds and the dir of <html> as the provider mounts, the page writes dir, the provider hears of it, setDirection and toggleDirection run and detectDirection is switched, and replays every step of the model's state graph against the built component in the browser project. Use when a change edits DirectionProvider, createDirection, packages/core/src/direction-states.ts, formal/direction, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal direction

## The promise

A provider holds `initialDirection` until it mounts. With `detectDirection` it then takes the `dir` of `<html>` and follows each later change of it, while the value is `ltr` or `rtl`, and no read of the page writes it. Without `detectDirection` only `setDirection` and `toggleDirection` change what it holds. Both write the direction on `<html>`, unless `<html>` already has it. A `detectDirection` turned on after the mount reads nothing until the page changes again.

`formal/direction/Direction.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/direction-states.ts`, through which `DirectionProvider` decides what it holds and when it writes the page, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/direction-model.browser.test.tsx` ties the model to the built component: it takes every step from every state on a real page, and compares the direction shown and the `dir` of `<html>`.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/direction-states.ts`: `directionRead`, `otherDirection`, `writesThePage` | The pure kernel: the direction after a read of the page, the direction a toggle gives, and whether a control writes the page. |
| `packages/core/src/direction.tsx`: `DirectionProvider`, `createDirection` | The component that calls the kernel, which the browser replay drives. |
| `formal/direction` | The model `Direction.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/direction-model.browser.test.tsx`, `packages/core/tests/direction-pages.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each of its 16 starts. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-direction
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/direction/Direction.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- A provider that detects from its mount on holds the direction `<html>` says, once no change is left to hear.
- A read of the page never writes it, and a value that is no direction leaves the held one.
- A provider that does not detect changes only by its controls.
- A control leaves `<html>` and the provider with one direction, and a toggle gives the other one.
- Turning detection on reads nothing, and a change that waits is always heard.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The browser tells a `MutationObserver` of a change in a microtask, so the code that wrote `dir` ends first. The model lets any other step come between the two.

## What this does not check

- Hydration, which the playground's direction drive in `verify-playground` covers.
- Two providers on one page, a reader outside a provider and the server's markup, which `packages/core/tests/direction.browser.test.tsx`, `packages/core/tests/direction.test.tsx` and the entries of `verify-component-spec` hold.
- How the components mirror, which `packages/core/tests/direction-mirror.browser.test.tsx` holds.
