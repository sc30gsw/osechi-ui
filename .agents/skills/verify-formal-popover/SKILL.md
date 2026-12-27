---
name: verify-formal-popover
description: Model-checks with TLC, on a hand-written TLA+ model, whether one Popover is open as its target is pressed, its context area is right-clicked, the page outside it is pressed, Escape is pressed in its dropdown or elsewhere, the browser goes back, an agent opens or closes it and the app grants, changes or disables it, controlled or not and under every setting of closeOnEscape and closeOnClickOutside, replays every step of the model's state graph against the kernel in packages/core/src/popover-states.ts that Popover calls, and against the built Popover in the browser project. Use when a change edits Popover, Popover.Target, Popover.ContextMenu, Popover.Dropdown, packages/core/src/popover-base.ts, packages/core/src/popover-states.ts, formal/popover, tests/formal-popover-differential.test.ts, tests/support/formal-popover-successors.ts, packages/core/tests/popover-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal popover

## The promise

A press on the target of an uncontrolled Popover toggles it. A right click on its context area opens it, and never closes it. A press outside and Escape in the dropdown dismiss an open one, each while its setting is on. A dismissal closes an uncontrolled Popover and asks the app of a controlled one, whose open state only the app moves. Escape gives focus back, and a press outside does not. Escape anywhere but in the dropdown leaves it open. A disabled Popover shows nothing and answers nothing.

`formal/popover/Popover.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `Popover.cfg`. The model restates the kernel in `packages/core/src/popover-states.ts`, through which Popover answers each request to open or close. `tests/formal-popover-differential.test.ts` ties the two: from every state TLC reaches, the step the kernel gives is the one the model takes. `packages/core/tests/popover-model.browser.test.tsx` ties the model to the built component: it takes every step from every state on a real page, and compares whether the dropdown shows, what `aria-expanded` says, what `onChange` asked, whether `onDismiss` was called and whether focus went back.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/popover-states.ts`: `answerTo`, `isShown` | The pure kernel: whether a request opens, closes, dismisses or gives focus back, and whether the dropdown shows. |
| `packages/core/src/popover-base.ts`: `createPopoverBase` | The code that calls the kernel, which the browser replay drives through `Popover`, `Popover.Target`, `Popover.ContextMenu` and `Popover.Dropdown`. |
| `packages/core/src/shown-value.ts`: `createShownValue` | It holds whether the Popover is open while the app gives none, and shows a press of the user before the load that `onChange` starts. The replay presses by script, so `packages/core/tests/shown-value.browser.test.tsx` covers a trusted press. |
| `formal/popover` | The model `Popover.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-popover-differential.test.ts`, `tests/support/formal-popover-successors.ts` | The kernel replay, and the number of states pinned, 48. |
| `packages/core/tests/popover-model.browser.test.tsx`, `packages/core/tests/popover-pages.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph but the back gesture, by the shortest path to each state. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-popover
```

## What holds

- Only the app moves a controlled Popover, and only a controlled one asks.
- A press outside and Escape in the dropdown dismiss exactly while their settings are on and the dropdown shows.
- A right click on the context area opens a closed Popover, asks the app of a controlled one, and leaves an open one open.
- Escape on the target leaves the dropdown open.
- Focus goes back only at a dismissal by Escape or by a back gesture.
- A disabled Popover answers nothing until the app enables it, and then shows what it held.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- An agent's step reaches the Popover within 50 milliseconds. The replay does not wait for the agent's report, which comes later when a step changes nothing.

## What this does not check

- A back gesture in a browser. The kernel replay alone holds it.
- Two nested Popovers, a Popover in a Modal, a Modal in a Popover, `returnFocus` and the transitions, which `packages/core/tests/popover.browser.test.tsx` holds.
- Where the dropdown goes, and which press of a mouse or a finger is a right click, which `packages/core/tests/popover-context-menu.browser.test.tsx` holds.
