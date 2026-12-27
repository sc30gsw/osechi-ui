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
- The indicator reads its place again when the target, an element between it and the parent, the parent or a child of one of them changes size or padding, when the children of the parent change, and when a transition around it ends. A target that moves for another reason, such as a change of its own margin, takes the indicator with it only at the next of these.
