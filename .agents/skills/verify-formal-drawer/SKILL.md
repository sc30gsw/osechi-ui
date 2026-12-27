---
name: verify-formal-drawer
description: Model-checks with TLC, on a hand-written TLA+ model, one Drawer as a finger presses it, pulls it, lets it go at rest or in a flick, and loses it to the browser, with one place to rest or two, and an app that closes it, keeps it open or moves it to another snap point, replays every step of the model's state graph against the kernel in packages/core/src/drawer-states.ts that createDrawerSwipe calls, and against the built Drawer in the browser project. Use when a change edits Drawer, Drawer.Root, Drawer.Content, Drawer.Overlay, packages/core/src/create-drawer-swipe.ts, packages/core/src/drawer-states.ts, packages/core/src/drawer-snap-points.ts, packages/core/src/drawer-gesture-target.ts, packages/core/src/drawer-base.ts, formal/drawer, tests/formal-drawer-swipe-differential.test.ts, tests/support/formal-drawer-swipe-successors.ts or packages/core/tests/drawer-model.browser.test.tsx.
---

# Verify formal drawer

## The promise

A finger that moves toward the Drawer's side pulls it, and one that moves along the side does not. Let go past a quarter of its way, or in a flick, the Drawer asks to close, and otherwise it goes back to where it rests, or to the snap point nearest to it. A Drawer that the app keeps open goes back too. The app hears of a snap point only when the Drawer goes to another one. A Drawer that the app moves while it is pulled stays under the finger.

`formal/drawer/DrawerSwipe.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `DrawerSwipe.cfg`. The model restates the kernel in `packages/core/src/drawer-states.ts`. `tests/formal-drawer-swipe-differential.test.ts` ties the two: from every state TLC reaches, the step the kernel gives is the one the model takes. `packages/core/tests/drawer-model.browser.test.tsx` ties the model to the built component: it takes every step from every state on a real page, and compares whether the Drawer is open and pulled, how far it is from its side, and what the app was told.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/drawer-states.ts` | The pure kernel: when a move starts a pull, how far it goes, and where the Drawer goes when it is let go. |
| `packages/core/src/drawer-snap-points.ts` | How far from its largest size a snap point puts the Drawer, and which one is the largest. |
| `packages/core/src/create-drawer-swipe.ts`: `createDrawerSwipe` | The code that calls the kernel, which the browser replay drives through `Drawer`. |
| `packages/core/src/drawer-gesture-target.ts` | A press on a field, which never pulls. `packages/core/spec/drawer-behaviour.ts` holds the other presses and the content that scrolls first. |
| `packages/core/src/drawer-base.ts`: `createDrawerBase` | Where the Drawer rests and how it is moved, at the bottom of the page alone. |
| `formal/drawer` | The model `DrawerSwipe.tla` with its `.cfg` and its view. |
| `tests/formal-drawer-swipe-differential.test.ts`, `tests/support/formal-drawer-swipe-successors.ts` | The kernel replay, and the number of states pinned, 87. |
| `packages/core/tests/drawer-model.browser.test.tsx`, `packages/core/spec/drawer-actions.ts` | The browser replay of every step of the graph, by the shortest path to each state. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-drawer
```

## What holds

- Only the end of a pull tells the app anything.
- A finger at rest closes the Drawer only past a quarter of its way.
- A press alone moves nothing, on the content or on the handle.
- A press that the browser takes, or a swipe that the app turns off, puts the Drawer back.
- Every opening starts at the default snap point.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- The replay gives each pointer event its time by hand, so that a slow machine changes no speed.

## What this does not check

- A real finger, whose moves the browser may take for a scroll.
- The other three sides, which `apps/playground/tests/drawer.e2e.ts` holds.
- The transitions. `packages/core/tests/drawer-leaves.browser.test.tsx` holds that a pulled Drawer slides out from where it was let go.
