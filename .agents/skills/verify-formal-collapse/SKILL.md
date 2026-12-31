---
name: verify-formal-collapse
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/collapse-states.ts, one Collapse whose expanded changes at any time, under keepMounted, and which can leave the page while it moves. Use when a change edits Collapse, packages/core/src/collapse-states.ts, packages/core/src/after-transitions.ts or formal/collapse.
---

# Verify formal collapse

## The promise

Each change of `expanded` calls `onTransitionStart` once. The change calls `onTransitionEnd` once, after its own transitions, unless another change interrupts it or the Collapse leaves the page. A transition of an interrupted change that ends late reports nothing, even when `expanded` has the same value again. The content is cut to the box exactly while a change is under way. With `keepMounted={false}` the content stays until the collapse has ended.

`formal/collapse/Collapse.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/collapse-states.ts`, which `Collapse` calls, so tla-ts checks the model's rules on the code that ships.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/collapse-states.ts`: `motionAfter`, `isSettledBy`, `atRest`, `reportsEnd`, `holdsContent` | The pure kernel that `Collapse` calls, and `Accordion.Panel` all of it but `holdsContent`: whether a value of `expanded` is a change, whether the behaviour settled that change, whether a wait may report its end, and whether the content is in the document. |
| `packages/core/src/Collapse.tsx`: `Collapse` | It calls `onTransitionStart` and `onTransitionEnd`, writes `data-moving` and renders its content by the kernel. No check of this skill renders it: `packages/core/tests/collapse.browser.test.tsx` does. |
| `formal/collapse` | The model `Collapse.tla.ts`, its chart setup `Collapse.chart.ts` and its view `Collapse.view.ts`. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-collapse
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/collapse/Collapse.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- A Collapse moves exactly from the start it reports to the end it reports.
- An end comes only from the change under way, and an interrupted change never reports one.
- A Collapse that left the page reports nothing.
- A change that no other change follows always ends.
- The content is in the document while `expanded` is true or the panel is shown, and is gone once collapsed unless `keepMounted` is on.
- At rest the panel shows exactly what `expanded` says.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The UI SDK settles each change that no other change interrupts, and drops its own work for a change that one does.
- `Collapse` waits for the transitions of one change at a time beside those of an earlier one. The model holds every earlier wait as one.

## What this does not check

- That the page agrees with the model. `packages/core/tests/collapse.browser.test.tsx` drives a change, an interrupted one, one undone in the same task, and the removal of the content.
- The size, the opacity and the timing of the transition, which the look entries and the same browser tests check.
- `packages/core/src/AccordionPanel.tsx`, the second caller of the kernel. It feeds the kernel what the behaviour says is open and not the accordion's value, because Solid can hold that value for a fetch while the panel already moves, and writes `data-moving` straight to the element for the same reason. It keeps its item beside the motion, so another item value is no movement, and hears a change made during a fetch, and every end, one microtask late. `packages/core/tests/accordion.browser.test.tsx` drives it.
