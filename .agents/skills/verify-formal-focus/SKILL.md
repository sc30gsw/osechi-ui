---
name: verify-formal-focus
description: Model-checks with tla-ts, on models in TypeScript that call the kernel in packages/primitives/src/internal-focus-decisions.ts, which of two nested focus traps and one beside them holds Tab as they turn on and off and focus moves, where Tab and Shift+Tab move focus in a trap with up to three stops that take focus or not, and whether createFocusReturn gives focus back at a close, and replays every step of each model's state graph against the primitives themselves in the browser project. Use when a change edits createFocusTrap, createFocusReturn, packages/primitives/src/internal-focus-decisions.ts, tabTargetsFrom in packages/primitives/src/internal-tabbable.ts, formal/focus, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal focus

## The promise

A focus trap that is on holds Tab only while focus is inside it, and of nested traps the innermost one that holds focus does. A click or a script moves focus anywhere, whatever traps are on, and where no trap holds focus Tab is the browser's. Tab in a trap moves focus to the next stop that takes focus, Shift+Tab to the previous one, and both wrap at the ends. Focus stays where it is only when no other stop takes it. A trap that turns on takes focus into it, but leaves focus on another element inside that focus moved to in the meantime. A surface that closes gives focus back to the element that had it at the open only when `shouldReturnFocus` is on and focus is on nothing, on the body, or inside the surface's element.

`formal/focus` holds three models. `TabHold.tla.ts` turns a trap, a trap inside it and a trap beside them on and off, moves focus as a trap turns on, moves focus into each, outside them all or to the body, and presses Tab. `TabStep.tla.ts` presses Tab or Shift+Tab once from a stop, from the container or from an element that is no stop, with up to three stops that take focus or not. `FocusReturn.tla.ts` closes a surface once with focus on nothing, the body, inside the surface or elsewhere, a surface given or not and `shouldReturnFocus` on or off. The steps of each model call the kernel in `packages/primitives/src/internal-focus-decisions.ts`, so tla-ts checks the rules on the code that ships: `createFocusTrap` takes the first focus only when `takesFirstFocus` says so, and moves focus on Tab only when `holdsTab` says so, to the first stop `tabTargets` lists that takes focus, which `firstTaking` finds; `createFocusReturn` decides with `returnsFocus`. The browser project ties each model to the primitive: `packages/primitives/tests/create-focus-trap.browser.test.tsx` takes every step of `TabHold.tla.ts` on three real traps and every step of `TabStep.tla.ts` on a real trap with real stops, and `packages/primitives/tests/create-focus-return.browser.test.ts` takes the close of `FocusReturn.tla.ts` on a real surface, each comparing where focus goes with the model. The browser test reads each graph through `stateGraphOf`, a browser command in `tests/support/state-graph-command.ts` that runs tla-ts in Node.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-focus-decisions.ts`: `takesFirstFocus`, `holdsTab`, `tabTargets`, `firstTaking`, `returnsFocus` | The pure kernel the focus trap and the focus return decide through. |
| `packages/primitives/src/internal-tabbable.ts`: `tabTargetsFrom` | The function that lists the stops of the page for `tabTargets`; the tab step replay runs it on real stops. |
| `packages/primitives/src/create-focus-trap.ts`, `packages/primitives/src/create-focus-return.ts` | The primitives that call the kernel, which the browser replays drive. |
| `formal/focus` | The models `TabHold.tla.ts`, `TabStep.tla.ts` and `FocusReturn.tla.ts`, each with its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that each model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/primitives/tests/internal-focus-decisions.test.ts` | What the kernel does that no model state shows: `firstTaking` tries no candidate after the one that takes, and `returnsFocus` reads `shouldReturnFocus` only where a close may return focus. |
| `packages/primitives/tests/create-focus-trap.browser.test.tsx`, `packages/primitives/tests/create-focus-return.browser.test.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of each graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-focus
```

It runs tla-ts on the three models and the browser replays in each installed engine, then applies each break of `checks.ts` and expects its check to fail.

When the kernel or a model changes, run `node scripts/check-model-guards.ts formal/focus/TabHold.tla.ts`, `node scripts/check-model-guards.ts formal/focus/TabStep.tla.ts` and `node scripts/check-model-guards.ts formal/focus/FocusReturn.tla.ts` too. Each breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- Only a trap that is on and has focus inside holds Tab, and an inner trap holds it before the one around it.
- The browser moves Tab only when no trap that is on has focus inside.
- Focus can move to any place from any other, whatever traps are on.
- A trap that turns on ends with focus inside it, and focus that moved inside it meanwhile stays where it is.
- Tab lands only on a stop that takes focus, passes over none that does, and wraps only past the last one, to the far end.
- Focus stays where it is only when no other stop takes it.
- A close returns focus only from nothing, the body or inside a surface given, and only with `shouldReturnFocus` on.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Two nested traps and one beside them stand for any number: the rule speaks of the innermost trap around focus and the rest. Two documents need no model, since a trap asks only the traps on the path of the focused element.
- A click and a script are one step, since the trap reads neither. The browser replay moves focus with a script; `verify-primitives` clicks.
- A trap that turns on takes focus, on the next task, as one step. A move of focus before that task is part of the step. Three such moves stand for all: into the trap, out of it, and into the trap around it. The model tells no two elements of one trap apart, so the contract `createFocusTrap.initial.moved-meanwhile` holds a move between them.
- A stop that does not take focus is one whose `focus()` leaves it unfocused. The browser replay uses an anchor without `href`, which Chromium lists as a tab stop and does not focus, so there it goes through the trap's pass-over; an engine that does not list it reaches the same place.

## What this does not check

- The order of the stops: which elements are tab stops and in what order the engine visits them, which `verify-primitives` checks against the engine's own Tab order.
- Which element takes a trap's first focus, the scroll that follows it, a stop with Tab stops of its own, a radio group, a positive `tabindex` and a frame, which `verify-primitives` checks.
- Focus on nothing at a close in the browser: a document with a body never has a null `activeElement`, so only the model takes that state.
- A press outside a region (`createClickOutside`), which `verify-formal-click-outside` checks, and hotkey matching, which stays in `verify-primitives`: it needs string scanning a model cannot express.
- What counts as a change of `opened`: the model closes a surface once. That an accessor that runs again to the same value does nothing is the contract `createFocusReturn.open.equal-value-is-no-change` in `packages/primitives/spec/createFocusReturn.ts`, which `verify-component-spec` runs.
- How the Modal uses the trap and the return, which the Modal's own skills check.
- Firefox and WebKit on a machine where only Chromium is installed. CI runs every engine.
