---
name: verify-formal-carousel
description: Model-checks with TLC, on a hand-written TLA+ model, which slide a Carousel shows, where its keys leave focus and which of its callbacks run, for up to three slides that come and go, with and without a loop, in both orientations, with the arrow keys on or off, and on a second model what starts, holds and stops autoplay, and replays every step of the first model's state graph against the kernel in packages/carousel/src/internal-carousel-states.ts that Carousel calls, and of both against the built Carousel in the browser project. Use when a change edits Carousel, Carousel.Slide, packages/carousel/src/internal-carousel-states.ts, packages/carousel/src/internal-autoplay-states.ts, packages/carousel/src/internal-carousel-autoplay.ts, formal/carousel, tests/formal-carousel-differential.test.ts, tests/support/formal-carousel-successors.ts, packages/carousel/tests/carousel-model.browser.test.tsx, packages/carousel/tests/autoplay-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts, or the UI SDK's version.
---

# Verify formal carousel

## The promise

The slide shown is always one of the slides. Only a loop goes round. Every press of a control and every left or right arrow is announced, at an end too, and nothing else is. A new slide is told once. With no slides nothing moves. A key on an indicator moves focus to the indicator of the slide it shows. A key in a slide moves focus to the slide it shows. With the arrow keys off, a key moves the slides only from an indicator.

With `autoplay`, the slides move by themselves only while they play and no mouse is over them, and the last leads to the first. A press of a slide stops them, and focus that comes to a slide from the keyboard does too, unless `stopOnFocusIn` is off. They stay stopped, or with `stopOnInteraction` off they move again when neither a press nor focus holds them. A press of Next leaves them moving. With `stopOnLastSnap` they stop at the last slide. What plays always has a control that stops it. With reduced motion, only that control or the app's `play` starts them.

`formal/carousel/Carousel.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `Carousel.cfg`. The model restates the kernel in `packages/carousel/src/internal-carousel-states.ts`, through which `Carousel` decides what a key does and which control is off. `formal/carousel/Autoplay.tla` specifies autoplay. The UI SDK keeps its time, and `packages/carousel/src/internal-autoplay-states.ts` decides what a press and focus do. The browser replay ties the whole.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/carousel/src/internal-carousel-states.ts`: `answerToKey`, `landingOf` | The pure kernel that turns a key into a move, an announcement and a place for focus. |
| `packages/carousel/src/Carousel.tsx` | The component that asks the kernel and moves the UI SDK's carousel. The browser replay drives the built one. |
| `formal/carousel` | The models `Carousel.tla` and `Autoplay.tla`, each with its `.cfg`, its chart setup and its view. |
| `tests/formal-carousel-differential.test.ts`, `tests/support/formal-carousel-successors.ts` | The kernel replay, and the numbers of states pinned, 992 and 1,392. |
| `packages/carousel/tests/carousel-model.browser.test.tsx`, `packages/carousel/tests/support/steps-after-reset.ts`, `packages/carousel/tests/steps-after-reset.browser.test.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, for four setups that hold every pair of settings. |
| `packages/carousel/tests/autoplay-model.browser.test.tsx` | The browser replay of every step of the autoplay graph, for every value of its settings, with the timers held. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-carousel
```

## What holds

- For nought to three slides, given and taken away in any order.
- For each combination of loop, orientation and arrow keys in the kernel replay, and for each pair of them in the browser replay.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The browser replay runs with reduced motion and lets the slides come to rest before the next step.

## What this does not check

- Autoplay while a finger or a drag holds the slides, on a hidden page and out of view, which the UI SDK handles.
- A drag, a swipe or a scroll by the user, `slidesToScroll`, `align` and `dragFree`, which the UI SDK handles. `verify-component-spec` holds the props that set them.
- A key pressed while the slides still move. `packages/carousel/tests/carousel.browser.test.tsx` holds where focus goes then.
