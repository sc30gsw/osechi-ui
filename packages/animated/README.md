# @osechi/animated

Components for Osechi UI that move as part of what they do, and the frames that show an app in motion.

```tsx
import "@osechi/core/styles.css";
import "@osechi/animated/styles.css";
import { DeviceFrame } from "@osechi/animated";

function Preview() {
  return (
    <DeviceFrame device="browser" address="example.com" maw={640}>
      <img src="/first-page.png" alt="The first page of the app" />
    </DeviceFrame>
  );
}
```

The page links both stylesheets, in either order.

## Components

The package exports each component below with its props type, such as `DeviceFrameProps`.

- `DeviceFrame`, with `DeviceFrameProps`
- `UndoButton`, with `UndoButtonProps`

## Notes

- `UndoButton` gives a time limit, so it needs a way around it (WCAG 2.2.1). Give `undoDuration={Infinity}`, which waits for the press with no end, or keep another way to take the action back.
- Every `onAct` is followed by exactly one `onUndo` or `onSettle`. To put off the work itself until it can no longer be taken back, do it in `onSettle`. Closing the tab does not call `onSettle`.
