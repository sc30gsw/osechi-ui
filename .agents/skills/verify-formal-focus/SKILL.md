---
name: verify-formal-focus
description: Model-checks with TLC, on hand-written TLA+ models, which focus trap guards as traps in two documents turn on and off, where a trap brings back focus that landed inside, before or after it for up to three stops that take focus or not, and whether createFocusReturn gives focus back at a close, replays every step of each model's state graph against the kernel in packages/primitives/src/internal-focus-decisions.ts that createFocusTrap and createFocusReturn call, and against the primitives themselves in the browser project. Use when a change edits createFocusTrap, createFocusReturn, packages/primitives/src/internal-focus-decisions.ts, focusFirst in packages/primitives/src/internal-focus.ts, formal/focus, tests/formal-differential.test.ts, tests/support/formal-successors.ts, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal focus

## The promise

Of the focus traps that are on in one document, only the one turned on last guards focus, and turning it off hands guarding back to the one turned on before it. A trap never hears the traps of another document. When focus lands outside the trap that guards, the trap moves it to its last stop that takes focus if focus landed before the trap from an element of the page, and to its first stop that takes focus otherwise, and to the container when no stop takes focus. Focus that lands inside the trap, or on a trap that does not guard, stays where it landed. A surface that closes gives focus back to the element that had it at the open only when `shouldReturnFocus` is on and focus is on nothing, on the body, or inside the surface's element.

`formal/focus` holds three hand-written TLA+ models, which TLC checks against the rules of their `.cfg` files. `TrapStack.tla` turns three traps in two documents on and off. `BringBack.tla` lands focus once on a trap that guards or not, inside, before or after it, from the page or from outside it, with up to three stops that take focus or not. `FocusReturn.tla` closes a surface once with focus on nothing, the body, inside the surface or elsewhere, a surface given or not and `shouldReturnFocus` on or off. Each model restates the kernel in `packages/primitives/src/internal-focus-decisions.ts`: `createFocusTrap` counts the newer traps of its document with `newerAfter`, guards when `guards` says so, and brings focus back to the edge `bringBackEdge` gives through `focusFirst`, which `firstTaking` drives; `createFocusReturn` decides with `returnsFocus`. `tests/formal-differential.test.ts` ties each model to the kernel: from every state TLC reaches, the state the kernel gives for each step is the one the model takes. The browser project ties each model to the primitive: `packages/primitives/tests/create-focus-trap.browser.test.tsx` takes every step of `TrapStack.tla` on real traps in two frames and every step of `BringBack.tla` on a real trap with real stops, and `packages/primitives/tests/create-focus-return.browser.test.ts` takes the close of `FocusReturn.tla` on a real surface, each comparing where focus goes with the model. The browser test reads each graph through `stateGraphOf`, a browser command in `tests/support/state-graph-command.ts` that runs TLC in Node.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-focus-decisions.ts`: `newerAfter`, `guards`, `bringBackEdge`, `firstTaking`, `returnsFocus` | The pure kernel the focus trap and the focus return decide through. |
| `packages/primitives/src/internal-focus.ts`: `focusFirst` | The one function that moves focus to the first stop that takes it, which `firstTaking` drives; the bring back replay runs it on real stops. |
| `packages/primitives/src/create-focus-trap.ts`, `packages/primitives/src/create-focus-return.ts` | The primitives that call the kernel, which the browser replays drive. |
| `formal/focus` | The models `TrapStack.tla`, `BringBack.tla` and `FocusReturn.tla`, each with its `.cfg`, its chart setup and its view. |
| `tests/formal-differential.test.ts`, `tests/support/formal-successors.ts`, `packages/primitives/tests/internal-focus-decisions.test.ts` | The kernel replay and the number of states pinned for each model, 128, 360 and 32, and what the kernel does that no model state shows: a trap tells its own token from another's, `firstTaking` tries no candidate after the one that takes, and `returnsFocus` reads `shouldReturnFocus` only where a close may return focus. |
| `packages/primitives/tests/create-focus-trap.browser.test.tsx`, `packages/primitives/tests/create-focus-return.browser.test.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of each graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-focus
```

It runs TLC on the three models, the kernel replay, and the browser replays in each installed engine, then applies each break of `checks.ts` and expects its check to fail.

## What holds

- Per document, at most one trap guards, one guards while any trap is on, and it is the trap turned on last.
- A trap that is off counts no newer trap, and a step of one document changes nothing a trap of another counts.
- A stop focus is brought back to takes focus: the first that does for focus after the trap or from outside the page, the last that does for focus before the trap from the page.
- Focus moves to the container only when no stop takes it, and moves at all only for a trap that guards and does not hold it.
- A close returns focus only from nothing, the body or inside a surface given, and only with `shouldReturnFocus` on.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- Three traps and two documents stand for any number: each rule speaks of the last trap on in a document and the rest.
- The traps' events are synchronous: `dispatchEvent` runs every listener of the document before it returns, so turning a trap on or off is one step of `TrapStack.tla`.
- Where focus landed is the trap's own reading, inside, before or after the container in tree order, and from outside the page when the focus event has no related target. The browser replay builds each reading with elements before, after and inside the container.
- A stop that does not take focus is one whose `focus()` leaves it unfocused. The browser replay uses an anchor without `href`, which Chromium lists as a tab stop and does not focus, so there it goes through the trap's pass-over; an engine that does not list it reaches the same place.

## What this does not check

- The order of the stops: which elements are tab stops and in what order the engine visits them, which `verify-primitives` checks against the engine's own Tab order.
- Focus that moves into a frame outside the trap, the trap's first focus when it turns on, and the scroll that follows it, which `verify-primitives` checks.
- Focus on nothing at a close in the browser: a document with a body never has a null `activeElement`, so only the kernel replay takes that state.
- What counts as a change of `opened`: the model closes a surface once. That an accessor that runs again to the same value does nothing is the contract `createFocusReturn.open.equal-value-is-no-change` in `packages/primitives/spec/createFocusReturn.ts`, which `verify-component-spec` runs.
- A press outside a region (`createClickOutside`) and hotkey matching, which stay in `verify-primitives`: the press needs a model of pointers with real pointer events, and the matching needs string scanning a model cannot express.
- How the Modal uses the trap and the return, which the Modal's own skills check.
- Firefox and WebKit on a machine where only Chromium is installed. CI runs every engine.
