# StatusIcon

A `StatusIcon` of `@osechi/animated` is a small round mark that says how a piece of work stands: waiting, running, done, failed or cancelled. It changes in place from one status to the next.

## Sub-features

- `status-icon-status`: `Wait`, `Run`, `Finish`, `Fail` and `Cancel` each show the mark of one status: grey, the primary colour, green, red and grey. The check, the exclamation mark and the cross are drawn, and the mark bounces once. From running to done, the arc closes to a ring first.
- `status-icon-value`: `At 60%` gives the mark a value. While it runs, the ring fills to the value and does not turn.
- `status-icon-look`: `Large` and `Own colour` change its size and its colour.
- `status-icon-name`: `Text tells it` takes its label away, so a screen reader reads the text beside it alone.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `StatusIcon` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each status, then each prop off and on.** `apps/playground/tests/status-icon.e2e.ts` drives "the buttons after it hydrate, each status shows its own mark, and each prop changes it, checked off and then on": it hides the rest of the page, presses each button, and reads the shapes that show, the filled share, the width, the colour, the role and the name.

## Gotchas

- Every shape is always in the page, and its `stroke-opacity` says whether it shows, or its `fill-opacity` for the disc. Read those, not `opacity`.
- The arc of a mark that does not run keeps its animation paused, so that it fades at the angle it had. `getAnimations` still lists it.
