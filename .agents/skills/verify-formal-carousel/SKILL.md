---
name: verify-formal-carousel
description: Model-checks with TLC, on a hand-written TLA+ model, which slide a Carousel shows, where its keys leave focus and which of its callbacks run, for up to three slides that come and go, with and without a loop, in both orientations, with the arrow keys on or off, and replays every step of the model's state graph against the kernel in packages/carousel/src/internal-carousel-states.ts that Carousel calls, and against the built Carousel in the browser project. Use when a change edits Carousel, Carousel.Slide, packages/carousel/src/internal-carousel-states.ts, formal/carousel, tests/formal-carousel-differential.test.ts, tests/support/formal-carousel-successors.ts, packages/carousel/tests/carousel-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts, or the UI SDK's version.
---

# Verify formal carousel

## The promise

The slide shown is always one of the slides. Only a loop goes round. Every press of a control and every left or right arrow is announced, at an end too, and nothing else is. A new slide is told once. With no slides nothing moves. A key on an indicator moves focus to the indicator of the slide it shows. A key in a slide moves focus to the slide it shows. With the arrow keys off, a key moves the slides only from an indicator.

`formal/carousel/Carousel.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `Carousel.cfg`. The model restates the kernel in `packages/carousel/src/internal-carousel-states.ts`, through which `Carousel` decides what a key does and which control is off.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/carousel/src/internal-carousel-states.ts`: `answerToKey`, `landingOf` | The pure kernel that turns a key into a move, an announcement and a place for focus. |
| `packages/carousel/src/Carousel.tsx` | The component that asks the kernel and moves the UI SDK's carousel. The browser replay drives the built one. |
| `formal/carousel` | The model `Carousel.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-carousel-differential.test.ts`, `tests/support/formal-carousel-successors.ts` | The kernel replay, and the number of states pinned, 992. |
| `packages/carousel/tests/carousel-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, for four setups that hold every pair of settings. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-carousel
```

## What holds

- For nought to three slides, given and taken away in any order.
- For each combination of loop, orientation and arrow keys in the kernel replay, and for each pair of them in the browser replay.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- The browser replay runs with reduced motion and lets the slides come to rest before the next step.

## What this does not check

- A drag, a swipe or a scroll by the user, `slidesToScroll`, `align` and `dragFree`, which the UI SDK handles. `verify-component-spec` holds the props that set them.
- A key pressed while the slides still move. `packages/carousel/tests/carousel.browser.test.tsx` holds where focus goes then.
