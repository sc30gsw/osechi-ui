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

The package exports each component below with its props type, such as `DeviceFrameProps`. Each member a component carries, such as `SwipeActions.Row`, is exported under its own name too, such as `SwipeActionsRow`.

- `DeviceFrame`, with `DeviceFrameProps`
- `SwipeActions`, with `SwipeActionsProps`, carries `SwipeActions.Row`, `SwipeActions.Content`, `SwipeActions.Actions`, `SwipeActions.Action`
