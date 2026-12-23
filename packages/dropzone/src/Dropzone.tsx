import { extend, stableClass, withProps } from "@osechi/core/authoring";
import type { JSX } from "@solidjs/web";
import { DropzoneFullScreen } from "#/src/DropzoneFullScreen.tsx";
import { DropzoneAccept, DropzoneIdle, DropzoneReject } from "#/src/dropzone-status.tsx";
import { DropzoneBase, type DropzoneProps } from "#/src/internal-dropzone-base.tsx";

export type { DropzoneProps, DropzoneVariant } from "#/src/internal-dropzone-base.tsx";

export function Dropzone(props: DropzoneProps): JSX.Element {
  return <DropzoneBase {...props} />;
}

Dropzone.Accept = DropzoneAccept;
Dropzone.Reject = DropzoneReject;
Dropzone.Idle = DropzoneIdle;
Dropzone.FullScreen = DropzoneFullScreen;
Dropzone.classes = {
  root: stableClass("Dropzone", "root"),
  inner: stableClass("Dropzone", "inner"),
};
Dropzone.extend = extend<DropzoneProps>;
Dropzone.withProps = withProps(Dropzone);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    Dropzone: DropzoneProps;
  }
}
