# Progress

A `Progress` draws how much of a task is done as a bar, and `Progress.Root` with `Progress.Section` and `Progress.Label` draws several named shares in one bar.

## Sub-features

- `progress-upload`: one bar. `Fill 80%`, `Indeterminate`, `Count the files`, `Shine`, `Animated`, `Large`, `Small corners`, `Green` and `Slow` each change one prop of it.
- `progress-storage`: two sections with labels. `White text` turns `autoContrast` off.
- `Stand up` and `Right to left` turn both bars.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Progress` section below `Skeleton`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each prop, off and on.** `apps/playground/tests/progress.e2e.ts` drives "the buttons after it hydrate, and each one changes the bars, checked with its prop off and then on": it captions each switch and measures the filled part against its track.
- **Reduced motion.** The same file drives "the light rests and a new value shows at once for a user who asks for reduced motion", lying down and standing up, and that an indeterminate bar rests at the start.

## Gotchas

- The `progressbar` role is on the filled section, not on the track, so read the track as its parent.
- While `Indeterminate` is on, the bar has no `aria-valuenow` and moves by a transform, so its box changes from frame to frame.
- A new value moves for 300 ms unless `Slow` makes it 800. Wait for `transitionend` before you measure the share.
