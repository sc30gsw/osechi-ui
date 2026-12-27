---
name: verify-formal-nav-link
description: Model-checks with TLC, on a hand-written TLA+ model, whether the nested links of one NavLink are open as it is clicked, takes Space, has Space held down, has a press prevented by a handler, is disabled and enabled, and its app takes, refuses or writes `opened`, and replays every step of the model's state graph against the kernel in packages/core/src/nav-link-states.ts that NavLink calls and against the built NavLink in the browser. Use when a change edits NavLink, packages/core/src/NavLink.tsx, packages/core/src/nav-link-states.ts, packages/core/src/asked-value.ts, formal/nav-link, tests/formal-nav-link-differential.test.ts, tests/support/formal-nav-link-successors.ts or packages/core/tests/nav-link-model.browser.test.tsx.
---

# Verify formal nav link

## The promise

A press opens the nested links of a `NavLink`, and the next one closes them. A click always counts. Space counts only on a link, because the Space of a button is a click of its own. Space held down is one press, and the page does not scroll under it. A disabled `NavLink` ignores both and calls no `onClick`, and a press whose handler prevents the default changes nothing. Where the app holds `opened`, only the app moves it, and a second press before the app has answered asks for the opposite of the first.

When this breaks, one Space opens and closes at once, a menu flickers while Space is down, a disabled menu opens, or two quick presses ask for the same state twice.

`formal/nav-link/NavLink.tla` is the hand-written TLA+ specification of that behaviour: who holds `opened`, whether the root is a button, whether it is disabled, the state that shows, the state the app is asked for, the handler the last press called, and whether that press stopped the browser's own action. TLC checks every rule of `NavLink.cfg`. `tests/formal-nav-link-differential.test.ts` ties the model to the kernel: from each of the 100 states TLC reaches, the steps the kernel gives are the ones the model takes. `packages/core/tests/nav-link-model.browser.test.tsx` ties the model to the page: it takes every step from every state on a built `NavLink`, and reads `aria-expanded`, `aria-disabled`, the element, what `onChange` was given, the handler that ran and `defaultPrevented`.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/nav-link-states.ts`: `navLinkOutcome` | The pure kernel that decides whether a press changes the nested links, whether it stops the browser's own action, and whether `onClick` hears it. |
| `packages/core/src/NavLink.tsx`: `NavLink` | It gives the kernel the element, `disabled` and the event, and does what the kernel says. Only the browser replay covers it. |
| `packages/core/src/asked-value.ts`: `createAskedValue` | The state the next press starts from while the app has not answered. The successors restate it, so only the browser replay covers it. |
| `formal/nav-link` | The model `NavLink.tla` with its `.cfg`, its chart setup `NavLink.chart.ts` and its view `NavLink.view.ts`. |
| `tests/formal-nav-link-differential.test.ts`, `tests/support/formal-nav-link-successors.ts` | The replay: the state graph TLC dumps against the kernel's steps, and the number of states pinned, 100. |
| `packages/core/tests/nav-link-model.browser.test.tsx` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-nav-link
```

A break that TLC reports is a rule of the model: read its path with pstack `/statechart`. A break of the first replay is a kernel and a model that differ. A break of the browser replay names the steps to take on the page.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- The link has nested links. One without them opens nothing.
- The app answers a press before it writes `opened` or `disabled` for a reason of its own, because the update that brings the write is an answer too.

## What this does not check

- A press by a real pointer or key: the browser replay sends events by script. The drive `apps/playground/tests/nav-link.e2e.ts` presses with both.
- What a link without nested links does, which the `NavLink` entries of `verify-component-spec` check.
- How the panel moves as it opens and closes, which `verify-formal-collapse` checks.
- An app that changes `component` or `href`, so that a button becomes a link while it shows.
