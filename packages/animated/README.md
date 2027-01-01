# @osechi/animated

Components that move as part of what they do, for Osechi UI, for Solid 2.0. Each one works without motion too, for a reader who asks for less of it.

```tsx
import "@osechi/core/styles.css";
import "@osechi/animated/styles.css";
import { UndoButton } from "@osechi/animated";

function ArchiveButton(props: { archive: () => void; putBack: () => void }) {
  return (
    <UndoButton
      onAct={props.archive}
      onUndo={props.putBack}
      undoLabel="Undo"
      settledLabel="Archived"
    >
      Archive
    </UndoButton>
  );
}
```

The page links both stylesheets, in either order.

## Components

The package exports each component below with its props type, such as `UndoButtonProps`.

- `UndoButton`, with `UndoButtonProps`

## Notes

- `UndoButton` gives a time limit, so it needs a way around it (WCAG 2.2.1). Give `undoDuration={null}`, which waits for the press with no end, or keep another way to take the action back.
- Every `onAct` is followed by exactly one `onUndo` or `onSettle`. To put off the work itself until it can no longer be taken back, do it in `onSettle`. Closing the tab does not call `onSettle`.

## Quickstart

From the repository root, with the Vite+ CLI (`vp`). Without a global `vp`, put `pnpm exec` in front of each command.

```bash
vp install
vp run -r build
```
