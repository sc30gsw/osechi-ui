---
name: verify-formal-nav-link
description: Model-checks with TLC, on a hand-written TLA+ model, whether the nested links of one NavLink are open as it is clicked, takes Space, has a press prevented by a handler, is disabled and enabled, and its app takes, refuses or writes `opened`, and replays every step of the model's state graph against the kernel in packages/core/src/nav-link-states.ts that NavLink calls. Use when a change edits NavLink, packages/core/src/NavLink.tsx, packages/core/src/nav-link-states.ts, packages/core/src/asked-value.ts, formal/nav-link, tests/formal-nav-link-differential.test.ts or tests/support/formal-nav-link-successors.ts.
---

# Verify formal nav link

## The promise

A press opens the nested links of a `NavLink`, and the next one closes them. A click always counts. Space counts only on a link, because the Space of a button is a click of its own. A disabled `NavLink` ignores both and calls no `onClick`, and a press whose handler prevents the default changes nothing. Where the app holds `opened`, only the app moves it, and a second press before the app has answered asks for the opposite of the first.

When this breaks, one Space opens and closes at once, a disabled menu opens, or two quick presses ask for the same state twice.

`formal/nav-link/NavLink.tla` is the hand-written TLA+ specification of that behaviour: who holds `opened`, whether the root is a button, whether it is disabled, the state that shows, the state the app is asked for, and the handler the last press called. TLC checks every rule of `NavLink.cfg`. `tests/formal-nav-link-differential.test.ts` ties the model to the kernel: from each of the 96 states TLC reaches, the steps the kernel gives are the ones the model takes.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/nav-link-states.ts`: `navLinkOutcome`, `hearsTheClick` | The pure kernel that decides whether a press changes the nested links and whether `onClick` hears it. |
| `formal/nav-link` | The model `NavLink.tla` with its `.cfg`, its chart setup `NavLink.chart.ts` and its view `NavLink.view.ts`. |
| `tests/formal-nav-link-differential.test.ts`, `tests/support/formal-nav-link-successors.ts` | The replay: the state graph TLC dumps against the kernel's steps, and the number of states pinned, 96. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-nav-link
```

A break that TLC reports is a rule of the model: read its path with pstack `/statechart`. A break of the replay is a kernel and a model that differ.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- The link has nested links. One without them opens nothing.
- The app answers a press before it writes `opened` for a reason of its own.

## What this does not check

- That `NavLink.tsx` gives the kernel the right element, `disabled` and event, and what the page then shows. The `NavLink` entries of `verify-component-spec` and the drive `apps/playground/tests/nav-link.e2e.ts` press the built component.
- How the panel moves as it opens and closes, which `verify-formal-collapse` checks.
- An app that changes `component` or `href`, so that a button becomes a link while it shows.
