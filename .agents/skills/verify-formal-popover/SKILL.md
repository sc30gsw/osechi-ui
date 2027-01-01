---
name: verify-formal-popover
description: Model-checks with tla-ts, on two models in TypeScript that call the kernels in packages/core/src/popover-states.ts and packages/core/src/popover-group-states.ts, whether one Popover is open as its target is pressed, its context area is right-clicked, the page outside it is pressed, Escape is pressed in its dropdown or elsewhere, the browser goes back, an agent opens or closes it, another of its group opens and the app grants, changes or disables it, controlled or not and under every setting of closeOnEscape and closeOnClickOutside, and which of three Popovers in a Popover.Group stay open as one opens, replays every step of each model's state graph against the built components in the browser project. Use when a change edits Popover, Popover.Target, Popover.ContextMenu, Popover.Dropdown, Popover.Group, packages/core/src/popover-base.ts, packages/core/src/popover-group.tsx, either kernel, formal/popover, formal/popover-group, packages/core/tests/popover-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal popover

## The promise

A press on the target of an uncontrolled Popover toggles it. A right click on its context area opens it, and never closes it. A press outside and Escape in the dropdown dismiss an open one, each while its setting is on. A dismissal closes an uncontrolled Popover and asks the app of a controlled one, whose open state only the app moves. Escape gives focus back, and a press outside does not. Escape anywhere but in the dropdown leaves it open. A disabled Popover shows nothing and answers nothing.

In a `Popover.Group` a Popover that opens asks the one that was open to close, once. One that keeps its own state closes, and the app of a controlled one decides. That close is no dismissal and gives no focus back.

`formal/popover/Popover.tla.ts` and `formal/popover-group/PopoverGroup.tla.ts` are the models of that behaviour. Their steps call the kernel in `packages/core/src/popover-states.ts`, through which Popover answers each request to open or close, and the one in `packages/core/src/popover-group-states.ts`, through which a group picks the member to close. So tla-ts checks the models' rules on the code that ships. `packages/core/tests/popover-model.browser.test.tsx` ties the models to the built components. It takes every step of the group model and compares which dropdowns show. It takes every step of the Popover model from every state on a real page, and compares whether the dropdown shows, what `aria-expanded` says, what `onChange` asked, whether `onDismiss` was called and whether focus went back.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/popover-states.ts`: `answerTo`, `isShown` | The pure kernel: whether a request opens, closes, dismisses or gives focus back, and whether the dropdown shows. |
| `packages/core/src/popover-group-states.ts`: `groupAfterOpen`, `groupAfterLeave` | The pure kernel of the group: which member is current, and which one an opening closes. |
| `packages/core/src/popover-base.ts`: `createPopoverBase`, `packages/core/src/popover-group.tsx`: `PopoverGroup` | The code that calls the kernels, which the browser replay drives through `Popover`, `Popover.Target`, `Popover.ContextMenu`, `Popover.Dropdown` and `Popover.Group`. |
| `packages/core/src/shown-value.ts`: `createShownValue` | It holds whether the Popover is open while the app gives none, and shows a press of the user before the load that `onChange` starts. The replay presses by script, so `packages/core/tests/shown-value.browser.test.tsx` covers a trusted press. |
| `formal/popover`, `formal/popover-group` | The two models, each with its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that each model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/popover-model.browser.test.tsx`, `packages/core/tests/popover-pages.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the group's graph, and of every step of the Popover's graph but the back gesture, by the shortest path to each state. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-popover
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts formal/popover/Popover.tla.ts` and `node scripts/check-model-guards.ts formal/popover-group/PopoverGroup.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- Only the app moves a controlled Popover, and only a controlled one asks.
- A press outside and Escape in the dropdown dismiss exactly while their settings are on and the dropdown shows.
- A right click on the context area opens a closed Popover, asks the app of a controlled one, and leaves an open one open.
- Escape on the target leaves the dropdown open.
- Focus goes back only at a dismissal by Escape or by a back gesture.
- At most one Popover of a group that keeps its own state is shown, and a Popover that opens is not closed by its own opening.
- An app that refuses to close its Popover leaves the new one current.
- A disabled Popover answers nothing until the app enables it, and then shows what it held.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- An agent's step reaches the Popover within 50 milliseconds. The replay does not wait for the agent's report, which comes later when a step changes nothing.

## What this does not check

- A back gesture in a browser. The model alone holds it.
- Two nested Popovers, a Popover in a Modal, a Modal in a Popover, `returnFocus` and the transitions, which `packages/core/tests/popover.browser.test.tsx` holds.
- A group whose members are nested, start open or unmount, the callbacks and the focus of a member that the group closed, and an app that closes its Popover later than it is asked to. `packages/core/tests/popover-group.browser.test.tsx` holds all but the last.
- Where the dropdown goes, and which press of a mouse or a finger is a right click, which `packages/core/tests/popover-context-menu.browser.test.tsx` holds.
