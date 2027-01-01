---
name: verify-formal-expanding-status
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/animated/src/internal-expanding-status-states.ts, whether the card of one ExpandingStatus is open and where the focus is as its target, a control in the card, the card itself and the page outside are pressed, Escape is pressed with the focus in each place, and its app takes, refuses or writes `opened`, under every setting of closeOnClickOutside and closeOnEscape, and replays every step of the model's state graph against the built ExpandingStatus in the browser project. Use when a change edits ExpandingStatus, packages/animated/src/internal-expanding-status-states.ts, packages/animated/src/internal-pressed-control.ts, packages/core/src/asked-value.ts, packages/core/src/innermost-keys.ts, formal/expanding-status, packages/animated/tests/expanding-status-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal expanding status

## The promise

A press of the small status opens its card, and the next one closes it. While the card is open, a press of the card beside its controls closes it, and a press of a control leaves it open. A press outside and Escape close it, each unless its setting is off. Escape pressed on another control of the page belongs to that control. When the card closes with the focus in it, the focus goes back to the status. Where the app holds `opened`, only the app moves the card, and a second press before the app has answered asks for the opposite of the first.

When this breaks, a card cannot be put away, one Escape closes a dialog and the card at once, or the focus is lost in a card that no one sees.

`formal/expanding-status/ExpandingStatus.tla.ts` is the model of that behaviour: who holds `opened`, the two settings, whether the card is open, what the app is asked for, and where the focus is. Its steps call the kernel in `packages/animated/src/internal-expanding-status-states.ts`, through which `ExpandingStatus` decides what each press and key asks for, so tla-ts checks the model's rules on the code that ships. `packages/animated/tests/expanding-status-model.browser.test.tsx` ties the model to the page: it takes every step from every state on a built `ExpandingStatus`, and reads `aria-expanded`, what `onOpenedChange` was given and the element with the focus.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/animated/src/internal-expanding-status-states.ts`: `askedFor` | The pure kernel that decides what a press or Escape asks for. |
| `packages/animated/src/ExpandingStatus.tsx`, `packages/animated/src/ExpandingStatusTarget.tsx`, `packages/animated/src/ExpandingStatusDetails.tsx`, `packages/core/src/innermost-keys.ts`, `packages/animated/src/internal-pressed-control.ts` | They tell the kernel what was pressed and where the focus is, and do what it says. Only the browser replay covers them. |
| `packages/core/src/asked-value.ts`: `createAskedValue` | The state the next press starts from while the app has not answered. The model restates it, so only the browser replay covers it. |
| `formal/expanding-status` | The model `ExpandingStatus.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/animated/tests/expanding-status-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-expanding-status
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/expanding-status/ExpandingStatus.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

A break of the browser replay names the steps to take on the page.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- A press beside a control takes the focus from where it was, as a browser does on text.
- The app answers a press before it writes `opened` for a reason of its own, because the update that brings the write is an answer too.

## What this does not check

- A press by a real pointer or key: the browser replay sends events by script. The drive `apps/playground/tests/expanding-status.e2e.ts` presses with both.
- One status inside another, and which of the two an Escape makes small, which `packages/animated/tests/expanding-status.browser.test.tsx` checks.
- How the surface moves and where it stands on the screen, which `packages/animated/tests/expanding-status.browser.test.tsx` checks.
- An app that changes `closeOnClickOutside` or `closeOnEscape` while the card is open.
