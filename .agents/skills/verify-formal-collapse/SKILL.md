---
name: verify-formal-collapse
description: Model-checks with TLC, on a hand-written TLA+ model, one Collapse whose expanded changes at any time, under keepMounted, and which can leave the page while it moves, and replays every step of the model's state graph against the kernel in packages/core/src/collapse-states.ts that Collapse calls. Use when a change edits Collapse, packages/core/src/collapse-states.ts, packages/core/src/after-transitions.ts, formal/collapse, tests/formal-differential.test.ts or tests/support/formal-successors.ts.
---

# Verify formal collapse

## The promise

Each change of `expanded` calls `onTransitionStart` once. The change calls `onTransitionEnd` once, after its own transitions, unless another change interrupts it or the Collapse leaves the page. A transition of an interrupted change that ends late reports nothing, even when `expanded` has the same value again. The content is cut to the box exactly while a change is under way. With `keepMounted={false}` the content stays until the collapse has ended.

`formal/collapse/Collapse.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `Collapse.cfg` over 60 states. The model restates the kernel in `packages/core/src/collapse-states.ts`, which `Collapse` calls, and `tests/formal-differential.test.ts` ties the two: from every state TLC reaches, the steps the kernel gives are the steps the model takes.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/collapse-states.ts`: `motionAfter`, `isSettledBy`, `atRest`, `reportsEnd`, `holdsContent` | The pure kernel that `Collapse` calls, and `Accordion.Panel` all of it but `holdsContent`: whether a value of `expanded` is a change, whether the behaviour settled that change, whether a wait may report its end, and whether the content is in the document. |
| `packages/core/src/Collapse.tsx`: `Collapse` | It calls `onTransitionStart` and `onTransitionEnd`, writes `data-moving` and renders its content by the kernel. No check of this skill renders it: `packages/core/tests/collapse.browser.test.tsx` does. |
| `formal/collapse` | The model `Collapse.tla` with its `.cfg`, its chart setup `Collapse.chart.ts` and its view `Collapse.view.ts`. |
| `tests/formal-differential.test.ts`, `tests/support/formal-successors.ts` | The replay: the state graph TLC dumps against the kernel's steps, and the number of states pinned, 60. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-collapse
```

## What holds

- A Collapse moves exactly from the start it reports to the end it reports.
- An end comes only from the change under way, and an interrupted change never reports one.
- A Collapse that left the page reports nothing.
- A change that no other change follows always ends.
- The content is in the document while `expanded` is true or the panel is shown, and is gone once collapsed unless `keepMounted` is on.
- At rest the panel shows exactly what `expanded` says.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The UI SDK settles each change that no other change interrupts, and drops its own work for a change that one does.
- `Collapse` waits for the transitions of one change at a time beside those of an earlier one. The model holds every earlier wait as one.

## What this does not check

- That the page agrees with the model. `packages/core/tests/collapse.browser.test.tsx` drives a change, an interrupted one, one undone in the same task, and the removal of the content.
- The size, the opacity and the timing of the transition, which the look entries and the same browser tests check.
- `packages/core/src/AccordionPanel.tsx`, the second caller of the kernel. It feeds the kernel what the behaviour says is open and not the accordion's value, because Solid can hold that value for a fetch while the panel already moves, and writes `data-moving` straight to the element for the same reason. It keeps its item beside the motion, so another item value is no movement, and hears a change made during a fetch, and every end, one microtask late. `packages/core/tests/accordion.browser.test.tsx` drives it.
