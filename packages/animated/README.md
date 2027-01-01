# @osechi/animated

Components that move as part of what they do, for Osechi UI, for Solid 2.0.

```tsx
import "@osechi/core/styles.css";
import "@osechi/animated/styles.css";
import { StatusIcon } from "@osechi/animated";

function Upload(props: { sent: boolean }) {
  return (
    <StatusIcon status={props.sent ? "done" : "running"} label={props.sent ? "Sent" : "Sending"} />
  );
}
```

The page links both stylesheets, in either order. The motion is CSS, so the package installs no motion library.

## Components

The package exports each component below with its props type, such as `StatusIconProps`.

- `StatusIcon`, with `StatusIconProps`
