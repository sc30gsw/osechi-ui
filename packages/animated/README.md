# @osechi/animated

Components for Osechi UI that move as part of what they do, and frames that show an app.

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

`ExpandingStatus` is a small status, such as a call, a timer or an upload, that grows in place into a card when it is pressed:

```tsx
import { ExpandingStatus } from "@osechi/animated";

function CurrentCall() {
  return (
    <ExpandingStatus position="top">
      <ExpandingStatus.Target>Call 0:12</ExpandingStatus.Target>
      <ExpandingStatus.Details>
        <p>Front desk</p>
        <button type="button">Hang up</button>
      </ExpandingStatus.Details>
    </ExpandingStatus>
  );
}
```

## Styles and peers

A component needs a build with the Solid plugin and the two stylesheets, in either order. The first holds the tokens that the second reads. In a Tailwind v4 app, import `@osechi/core/tailwind.css` and `@osechi/animated/tailwind.css` in their place.

The peers are `@osechi/core`, at the same version as this package, `solid-js` and `@solidjs/web`. `@osechi/core` has a peer of its own, `@osechi/primitives`, at that version too.

## Components

The package exports each component below with its props type, such as `ColorSchemeToggleProps`. Each member a component carries, such as `ExpandingStatus.Target`, is exported under its own name too, such as `ExpandingStatusTarget`.

- `ColorSchemeToggle`, with `ColorSchemeToggleProps`
- `DeviceFrame`, with `DeviceFrameProps`
- `ExpandingStatus`, with `ExpandingStatusProps`, carries `ExpandingStatus.Target`, `ExpandingStatus.Details`
- `HoldConfirm`, with `HoldConfirmProps`
- `StatusIcon`, with `StatusIconProps`
- `SwipeActions`, with `SwipeActionsProps`, carries `SwipeActions.Row`, `SwipeActions.Content`, `SwipeActions.Actions`, `SwipeActions.Action`
- `UndoButton`, with `UndoButtonProps`

## Notes

- `UndoButton` gives a time limit, so it needs a way around it (WCAG 2.2.1). Give `undoDuration={Infinity}`, which waits for the press with no end, or keep another way to take the action back.
- Every `onAct` is followed by exactly one `onUndo` or `onSettle`. To put off the work itself until it can no longer be taken back, do it in `onSettle`. Closing the tab does not call `onSettle`.
