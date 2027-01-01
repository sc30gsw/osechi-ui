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

The page links both stylesheets, in either order.

## Components

The package exports each component below with its props type, such as `DeviceFrameProps`. Each member a component carries, such as `ExpandingStatus.Target`, is exported under its own name too, such as `ExpandingStatusTarget`.

- `DeviceFrame`, with `DeviceFrameProps`
- `ExpandingStatus`, with `ExpandingStatusProps`, carries `ExpandingStatus.Target`, `ExpandingStatus.Details`
