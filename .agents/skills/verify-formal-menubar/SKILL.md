---
name: verify-formal-menubar
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/menubar-states.ts, which menu of one Menubar is open, what opened it, which target Tab reaches and where the focus is as its targets are pressed, the pointer comes and goes, keys are pressed on a target or in the open menu and its app takes, refuses or writes `openIndex`, for each trigger, with and without `loop` and with each menu disabled, and replays every step of the model's state graph against the built Menubar in the browser project. Use when a change edits Menubar, Menubar.Menu, Menubar.Target, Menubar.Dropdown, createMenubar, packages/core/src/menubar-states.ts, packages/core/src/create-menubar-state.ts, packages/core/src/menubar-menu.tsx, packages/core/src/focus-once-shown.ts, packages/core/src/asked-value.ts, packages/core/src/roving-step.ts, formal/menubar, packages/core/tests/menubar-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal menubar

## The promise

A press on a target opens its menu, and the next one closes it. A menu that the pointer opened stays at the first press. While no menu is open, the pointer opens one only with `trigger="hover"`; once one is open, the pointer on another target opens that one instead, and it takes no focus from the rest of the page. The arrow keys, Home and End pass over a disabled menu and take the open menu along. ArrowDown and ArrowUp open a menu at its first and last item. Escape and Tab close the open menu, and a menu that closes gives the focus of its items to its target. Tab always reaches one target, which is never a disabled one and is the one of the open menu. Where the app holds `openIndex`, only the app moves it.

When this breaks, two menus are open at once, a press closes the menu that the pointer has just opened, the focus is lost in a menu that is gone, or Tab reaches no menu.

`formal/menubar/Menubar.tla.ts` is the model of that behaviour for three menus: the trigger, who holds `openIndex`, `loop`, the disabled menu, the open menu, what opened it, the target that Tab reaches, where the focus is, and whether the pointer has left. Its steps call the kernel in `packages/core/src/menubar-states.ts`, through which `Menubar` decides them, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/menubar-model.browser.test.tsx` ties the model to the page: it takes every step from every state on a built `Menubar`, and reads `aria-expanded`, `tabindex`, the focused element and `getOpenSource`.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/menubar-states.ts`: `menubarPress`, `menubarEnter`, `menubarTargetKey`, `menubarDropdownKey`, `menubarDismissal`, `menubarStop` | The pure kernel that answers each press, pointer and key with the open menu, what opened it, the active menu and the focus. |
| `packages/core/src/create-menubar-state.ts`: `createMenubarState` | It holds the answers, asks an app that owns `openIndex`, and forgets what a refused request wanted. Only the browser replay covers it. |
| `packages/core/src/Menubar.tsx`, `packages/core/src/MenubarTarget.tsx`, `packages/core/src/menubar-menu.tsx`, `packages/core/src/MenubarDropdown.tsx`, `packages/core/src/focus-once-shown.ts` | They give the kernel each event and do what it says. Only the browser replay covers them. |
| `packages/core/src/asked-value.ts`, `packages/core/src/roving-step.ts` | The state while the app has not answered, and the step past a disabled menu. |
| `formal/menubar` | The model `Menubar.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/menubar-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-menubar
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/menubar/Menubar.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

A break of the browser replay names the steps to take on the page.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Every menu has an item that takes the focus.
- The app answers a request in the same update, or refuses it.

## What this does not check

- A press by a real pointer or key: the browser replay sends events by script. The drive `apps/playground/tests/menubar.e2e.ts` presses with both.
- The keys inside an open menu that stay in it, which `packages/core/tests/menu.browser.test.tsx` checks.
- Letters, Enter and Space, text that runs from right to left and menus that come and go, which `packages/core/tests/menubar.browser.test.tsx` checks.
- A menu that is disabled while the page shows.
