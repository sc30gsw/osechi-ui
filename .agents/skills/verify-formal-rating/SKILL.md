---
name: verify-formal-rating
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/rating-states.ts, which stars a Rating shows and what it calls onHover and onChange with, as a mouse comes and goes, the arrow keys move, the user asks for a rating, the focus leaves, it is switched off and its app takes, refuses or writes the value, with and without allowClear, and replays every step of the model's state graph against the built Rating in the browser project. Use when a change edits Rating, packages/core/src/create-rating.ts, packages/core/src/rating-states.ts, formal/rating, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal rating

## The promise

A `Rating` shows the stars under the mouse, or those an arrow key moved to, and else its value. Only a press, Space or Enter asks for a rating, and the stars show the answer at once. `allowClear` makes asking for the rating there is ask for 0. A rating that is switched off shows its value and calls nothing.

`formal/rating/Rating.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/rating-states.ts`, through which `Rating` decides what to show and call, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/rating-model.browser.test.tsx` ties the model to the built component: it takes every step from every state, and compares the calls and the stars shown.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/rating-states.ts`: `afterRatingSignal` | The pure kernel that decides what a star under the mouse, an arrow key, a blur and an ask show and call. |
| `packages/core/src/create-rating.ts`: `createRating` | The state of the component, which steps the kernel, which the browser replay drives. |
| `formal/rating` | The model `Rating.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives, 372 states. |
| `packages/core/tests/rating-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each of its 12 starts. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-rating
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/rating/Rating.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- Each star the mouse comes to is told once per visit, and leaving is told once.
- An arrow key shows its rating and calls nothing.
- A blur drops what only the arrow keys showed.
- An ask shows the value there is after it at once, also while the mouse is on another star.
- A value that the app refuses stays as it was, and the app is asked again.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- There are two stars, each whole. Which radio lies where on a star, `packages/core/tests/rating.browser.test.tsx` and the component spec hold.

## What this does not check

- What a real key or a finger makes the browser send, which `packages/core/tests/rating.browser.test.tsx` holds.
- A callback that changes the rating while it runs.
