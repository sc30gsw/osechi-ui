# SegmentedControl

A `SegmentedControl` lets a user choose one of a few options that all stay in sight, and a mark slides to the chosen one. The section holds a view that the app keeps, one with a colour and a disabled segment, one that stands upright, one wider than its place, one that can only be read, a disabled one, and one in a form.

## Sub-features

- `segmented-control-press`: a press moves the mark to its segment, and a segment that the app does not take leaves it.
- `segmented-control-keys`: an arrow key chooses the next segment that is not disabled.
- `segmented-control-narrow`: a control wider than its place scrolls, and the chosen segment comes into view.
- `segmented-control-held`: a control that can only be read and a disabled one keep their value.
- `segmented-control-form`: a form sends the segment, and its reset brings back the first one.
- `segmented-control-early`: a segment pressed before the page's script runs is kept.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `SegmentedControl` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Press.** Press `Month`, then `Year`, which the app does not take. `apps/playground/tests/segmented-control.e2e.ts` drives "a press slides the mark to its segment, and one the app does not take leaves it".
- **Keys.** The same file drives "an arrow key passes over a disabled segment".
- **Narrow.** The same file drives "a press on a segment that is half out of sight brings the whole of it into view".
- **Held.** The same file drives "a control that can only be read and a disabled one keep their value".
- **Form.** The same file drives "a form sends the segment, and its reset brings back the first one".
- **Early press.** The same file drives "a segment pressed before the page's script runs is kept, and one that the app or readOnly holds goes back".

## Gotchas

- The radio lies behind its label, so press the label.
- The mark takes 250 ms to arrive, so wait until it lies over the segment.
- `verify-formal-segmented-control` holds which segment shows and what the app is told, and `verify-component-spec` the parts and props.
