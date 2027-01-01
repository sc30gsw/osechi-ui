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

## Styles and peers

A component needs a build with the Solid plugin and the two stylesheets, in either order. The first holds the tokens that the second reads. In a Tailwind v4 app, import `@osechi/core/tailwind.css` and `@osechi/animated/tailwind.css` in their place.

The peers are `@osechi/core`, at the same version as this package, `solid-js` and `@solidjs/web`. `@osechi/core` has a peer of its own, `@osechi/primitives`, at that version too.

## Components

The package exports each component below with its props type, such as `DeviceFrameProps`.

- `DeviceFrame`, with `DeviceFrameProps`
- `HoldConfirm`, with `HoldConfirmProps`
- `SlideConfirm`, with `SlideConfirmProps`
- `SendButton`, with `SendButtonProps`
