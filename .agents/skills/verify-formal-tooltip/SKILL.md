---
name: verify-formal-tooltip
description: Model-checks with tla-ts, on two models in TypeScript that call the kernels in packages/core/src/tooltip-states.ts and packages/core/src/tooltip-group-states.ts, whether one Tooltip is shown as the pointer and the focus come and go, its target or the page outside it is pressed, Escape is pressed, a delay ends, an agent opens or closes it and the app changes or disables it, and which one of three tooltips in a Tooltip.Group is shown and when the next one skips its delay, and replays every step of each model's state graph against the built components in the browser project. Use when a change edits Tooltip, Tooltip.Group, packages/core/src/tooltip-base.ts, packages/core/src/tooltip-group.tsx, packages/core/src/hover-opener.ts, packages/core/src/delay-group.ts, either kernel, formal/tooltip, formal/tooltip-group, packages/core/tests/tooltip-model.browser.test.tsx or packages/primitives/tests/support/model-graph.ts.
---

# Verify formal tooltip

## The promise

The pointer on the target shows an uncontrolled Tooltip, after `openDelay` when there is one, and the pointer leaving hides it, after `closeDelay` when there is one. Focus from the keyboard shows it at once. Escape hides it while the pointer and the focus stay, and neither a move on the target nor the focus shows it again until one of them has left. A tooltip goes when the app puts another target in place of its own. With `events.click` a press alone shows and hides it. A controlled Tooltip moves only when its app says so. A disabled one shows nothing, and without `opened` it stays closed when it is enabled again.

In a `Tooltip.Group` at most one tooltip that keeps its own state is shown. The first one waits for the group's `openDelay`; while one is shown, or was a moment ago, the next one does not wait.

`formal/tooltip/Tooltip.tla.ts` and `formal/tooltip-group/TooltipGroup.tla.ts` are the models of that behaviour. Their steps call the kernels, so tla-ts checks the models' rules on the code that ships. `packages/core/tests/tooltip-model.browser.test.tsx` ties them to the built components: it takes the models' steps on a real page and compares what is shown after each one.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/tooltip-states.ts`: `tooltipAfter`, `tooltipEvents` | The pure kernel: whether a request shows or hides the tooltip, starts a wait, or keeps a move and the focus from showing it. |
| `packages/core/src/tooltip-group-states.ts` | The pure kernel of the group: which tooltip is shown, which ones close or stop waiting for it, and whether the group is warm. |
| `packages/core/src/tooltip-base.ts`, `packages/core/src/tooltip-hover.ts`, `packages/core/src/tooltip-focus.ts`, `packages/core/src/tooltip-press.ts`, `packages/core/src/tooltip-group.tsx`, `packages/core/src/hover-opener.ts`, `packages/core/src/delay-group.ts` | The code that calls the kernels, which the browser replay drives through `Tooltip` and `Tooltip.Group`. |
| `formal/tooltip`, `formal/tooltip-group` | The two models, each with its chart setup and view. |
| `scripts/check-model.ts` | The command that checks each rule, and that each model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/tooltip-model.browser.test.tsx`, `packages/core/tests/tooltip-pages.tsx`, `packages/primitives/tests/support/model-graph.ts` | The browser replay: every step of the group's graph, and every step of the tooltip's graph for each set of events with all settings on, all off, one off, and controlled. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-tooltip
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts formal/tooltip/Tooltip.tla.ts` and `node scripts/check-model-guards.ts formal/tooltip-group/TooltipGroup.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- Only the app moves a controlled Tooltip.
- Nothing under the pointer goes away by itself.
- Escape hides the tooltip though neither the pointer nor the focus moves.
- A delay that started always ends, and one that waits to open has the pointer on its target.
- Two tooltips of a group are never shown together, and a group with none shown cools.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- An agent's step that changes the tooltip reaches it within two frames. The replay does not wait for the agent's report, which comes a second later when a step changes nothing.
- The replay moves the clock by hand and dispatches the pointer's events. `packages/core/tests/tooltip.browser.test.tsx` holds the pointer and the Tab key of the engine.

## What this does not check

- The way between the target and the tooltip that stays open for the pointer, a touch, a target given by `target` and the transitions, which `packages/core/tests/tooltip.browser.test.tsx` holds.
- Focus on a member of a group right after Escape: the group model lets it show again, and its replay takes the focus away first.
- Targets of a group inside each other: the group model has the pointer on one target at a time. `packages/core/tests/tooltip-group.browser.test.tsx` holds them.
- A member of a group that its app controls or disables. A controlled one is shown beside another when its app says so.
- `Tooltip.Floating`, which `packages/core/tests/tooltip-floating.browser.test.tsx` holds.
- `HoverCard`, which asks the same kernels: `packages/core/tests/hover-card.browser.test.tsx` holds what it adds to them.
