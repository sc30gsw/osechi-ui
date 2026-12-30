---
name: verify-formal-menu
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernels in packages/core/src/menu-states.ts and packages/core/src/delayed-hover-states.ts, whether one Menu is open as its target is pressed, the pointer comes to and leaves its target and its dropdown, an item is pressed, it is dismissed, an agent opens it, a delay ends and the app changes or disables it, for each trigger, with a delay or none, controlled or not, and replays every step of the model's state graph against the built Menu in the browser project. Use when a change edits Menu, Menu.Target, Menu.Item, Menu.CheckboxItem, Menu.RadioItem, Menu.Dropdown, packages/core/src/menu-states.ts, packages/core/src/menu.tsx, formal/menu, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal menu

## The promise

With `trigger` `click` a press on the target opens a closed Menu and closes an open one, and the pointer does nothing. With `hover` the pointer opens it, after `openDelay`, and closes it once it has left the target and the dropdown, after `closeDelay`; a press does nothing. With `click-hover` a press also holds it open while the pointer leaves the target, until the pointer leaves the dropdown, an item is pressed or it is dismissed. An item or a dismissal closes it and drops the call that waits. A disabled Menu answers to nothing. A controlled one moves only when its app says so, and tells only a change.

`formal/menu/Menu.tla.ts` is the model of that behaviour. Its steps call the kernels through which `Menu` decides, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/menu-model.browser.test.tsx` ties the model to the built component: it takes every step from every state on a real page, and compares what is shown and which callback ran.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/menu-states.ts`: `menuAnswer`, `menuAfterDelay` | The pure kernel: what each request does, now or after a delay, and whether a press holds the Menu open. |
| `packages/core/src/delayed-hover-states.ts`: `askedAfter` | Whether a request waits. |
| `packages/core/src/menu.tsx`, `packages/core/src/menu-target.tsx`, `packages/core/src/MenuDropdown.tsx`, `packages/core/src/MenuItem.tsx`, `packages/core/src/menu-item-press.ts` | The parts that ask the kernel, which the browser replay drives. |
| `formal/menu` | The model `Menu.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts and the states its `.chart.ts` gives, 445 states. |
| `packages/core/tests/menu-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each of its 12 starts. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-menu
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/menu/Menu.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- A Menu that only a press opens never waits.
- A press holds a Menu only with `click-hover`, and what it holds is open or about to open.
- An item or a dismissal closes for good: nothing that waited opens the Menu again.
- `onOpen` and `onClose` run only for a change.
- A disabled Menu keeps what it is and calls nothing.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The model has no length of a delay.

## What this does not check

- What a press on a checkbox or radio item checks, which `packages/core/tests/menu-checks.browser.test.tsx` holds.
- An agent's opening on the page: the replay leaves `agentOpens` to the kernel.
- The focus, the arrow keys and the letters, which `packages/core/tests/menu.browser.test.tsx` holds.
- What Popover does with a press outside and Escape, which `verify-formal-popover` holds.
