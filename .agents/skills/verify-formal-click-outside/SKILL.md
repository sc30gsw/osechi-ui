---
name: verify-formal-click-outside
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/primitives/src/internal-press-decisions.ts, which presses of two pointers call the handler of createClickOutside as each goes down inside, inside a closed shadow root or outside, goes up, is cancelled, or loses the element it pressed, and replays every step of the model's state graph against the primitive itself in the browser project. Use when a change edits createClickOutside, packages/primitives/src/internal-press-decisions.ts, formal/click-outside, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal click outside

## The promise

With no list of events, `createClickOutside` calls its handler once for a press that starts outside its region and ends outside it, on an element that is still on the page, and for no other press. Each pointer is followed on its own. A press that ends, is cancelled, or whose end the page stops leaves nothing behind for the next one.

`formal/click-outside/ClickOutside.tla.ts` is the model of that behaviour for two pointers. Its steps call the kernel in `packages/primitives/src/internal-press-decisions.ts`, through which `createClickOutside` keeps the starts and decides, so tla-ts checks the model's rules on the code that ships. `packages/primitives/tests/create-click-outside.browser.test.ts` ties the model to the primitive: it takes every step from every state on a real page with pointer events, then sends each pointer's next `pointerup` outside, and compares when the handler runs. That last part shows a start the primitive kept when it should not have.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-press-decisions.ts`: `startsAfter`, `startedOutside` | The pure kernel that keeps where each pointer's press started and decides whether it may call the handler. |
| `packages/primitives/src/create-click-outside.ts`: `createClickOutside` | The primitive that steps the kernel, which the browser replay drives. |
| `formal/click-outside` | The model `ClickOutside.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/primitives/tests/internal-press-decisions.test.ts` | What the kernel does that no model state shows. |
| `packages/primitives/tests/create-click-outside.browser.test.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-click-outside
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/click-outside/ClickOutside.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- The handler runs only for a press that started outside and has just ended.
- A press that starts and ends outside, on an element still on the page, always runs it.
- An end or a cancel leaves no start of its pointer, and no pointer's step changes another's.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Two pointers stand for any number: each rule speaks of one pointer and the rest.
- One region stands for any number, since a region reads nothing of another.

## What this does not check

- A list of `events`, `capture`, and `enabled` or `nodes` that change in the middle of a press, which the tests and contracts of `verify-primitives` and `verify-component-spec` hold in part.
- A frame outside that takes focus. The primitive looks once after the window's `blur` and holds nothing between two looks, so the spec of `createClickOutside` and a real press in the browser test hold it.
- Real pointer input: the replay sends pointer events. The other tests of the same file press with a real pointer.
