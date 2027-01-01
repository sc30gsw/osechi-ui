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
- `HoldConfirm`, with `HoldConfirmProps`
- `SlideConfirm`, with `SlideConfirmProps`
- `SendButton`, with `SendButtonProps`
