# FloatingIndicator

A `FloatingIndicator` lies over the element given as `target`, inside `parent`, and slides to another target.

## Sub-features

- `floating-indicator-live`: the indicator under the chosen one of four ranges in `floating-indicator-parent`. Each switch, `Nothing chosen`, `A slide of 2 seconds`, `A longer first label`, `The first range last`, `Narrow, on several rows` and `Hidden`, changes one thing about the target, the parent or the slide. `The page from right to left` turns the whole page.
- `floating-indicator-slides`: how many slides `onTransitionStart` and `onTransitionEnd` have told of.
- `floating-indicator-waiting`: an indicator with `displayAfterTransitionEnd`, whose target and parent are held in plain variables. `Grow the second one` runs the transition it waits for.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `FloatingIndicator` section above `Overlay`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each switch off, then on.** `apps/playground/tests/floating-indicator.e2e.ts` drives "the indicator slides to the range that is chosen, and follows it through each switch, checked off and then on": it compares the painted box of the indicator with the box of the chosen range on both sides, and counts the slides.
- **Waiting for the parent, after hydration.** The same file drives "an indicator that waits for its parent is hidden until the parent has grown, over an element that a plain variable holds". The server renders no indicator, and the page hydrates before it is there.

## Gotchas

- `verify-component-spec` holds each prop, and `verify-formal-floating-indicator` holds what a slide does when something else happens in the middle of it.
- The indicator follows a resize of its target or of the parent in the frame that paints it, a target that takes another place among its siblings, and another `dir` on `<html>`. A target that something else moves, such as its margin, a sibling that grows in a parent of fixed size or a scroller between them, leaves the indicator behind until the next change that it hears of. The skill `verify-formal-floating-indicator` lists the other limits.
