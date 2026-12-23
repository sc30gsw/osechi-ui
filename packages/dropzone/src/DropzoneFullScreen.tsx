import { OptionalPortal, type PortalProps } from "@osechi/core";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  objectStyleOf,
  stableClass,
  type VariableProp,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { omit } from "solid-js";
import { dropzoneFullScreenVariables } from "#/src/DropzoneFullScreen.variables.ts";
import { DropzoneBase, type DropzoneProps } from "#/src/internal-dropzone-base.tsx";
import { createFilesOverPage } from "#/src/internal-full-screen.ts";

const styles = stylex.create({
  root: {
    backgroundColor: tokens["--osechi-color-body"],
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    inset: 0,
    padding: tokens["--osechi-spacing-xs"],
    position: "fixed",
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: {
      default: "opacity, visibility",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: "ease",
  },
  dropzone: { flexGrow: 1 },
  inner: {},
});

const passedToTheDropzone = [
  "acceptColor",
  "rejectColor",
  "variant",
  "radius",
  "disabled",
  "loading",
  "loaderProps",
  "onDropAny",
  "onDrop",
  "onReject",
  "accept",
  "maxSize",
  "maxFiles",
  "multiple",
  "validator",
  "openRef",
  "activateOnClick",
  "activateOnDrag",
  "activateOnKeyboard",
  "dragEventsBubbling",
  "preventDropOnDocument",
  "useFsAccessApi",
  "getFilesFromEvent",
  "onDragEnter",
  "onDragOver",
  "onDragLeave",
  "onFileDialogOpen",
  "onFileDialogCancel",
  "autoFocus",
  "name",
  "inputProps",
  "enablePointerEvents",
  "children",
] as const satisfies readonly (keyof DropzoneProps)[];

export type DropzoneFullScreenProps = ElementProps<
  "div",
  typeof styles,
  Pick<DropzoneProps, (typeof passedToTheDropzone)[number]> & {
    /** Shows while files are dragged over the page. */
    active?: boolean;
    zIndex?: VariableProp<
      typeof dropzoneFullScreenVariables,
      "dropzone-full-screen-z-index",
      number | string
    >;
    /** Renders in a `Portal`. */
    withinPortal?: boolean;
    /** The props of that `Portal`. */
    portalProps?: Omit<PortalProps, "children">;
  }
>;

const defaults = defaultsOf<DropzoneFullScreenProps>(dropzoneFullScreenVariables)({
  active: true,
  activateOnClick: false,
  withinPortal: true,
  zIndex: 9999,
});

const hidden: JSX.CSSProperties = {
  opacity: 0,
  "pointer-events": "none",
  visibility: "hidden",
};

export function DropzoneFullScreen(rawProps: DropzoneFullScreenProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const shows = createFilesOverPage(() => props.active);
  const { root, part } = createParts(dropzoneFullScreenVariables, styles, props, {
    keep: [...passedToTheDropzone, "active", "withinPortal", "portalProps"],
    variables: { "dropzone-full-screen-z-index": "zIndex" },
    keptStyle: () => (shows() ? {} : hidden),
  });
  const inner = part("inner");
  const passed = omit(props, (key) => !passedToTheDropzone.some((name) => name === key));
  return (
    <OptionalPortal {...props.portalProps} withinPortal={props.withinPortal}>
      <div {...root}>
        <DropzoneBase
          {...passed}
          onDrop={props.onDrop}
          {...part("dropzone")}
          unstyled={props.unstyled}
          classes={{ inner: inner.class }}
          styles={{ inner: objectStyleOf(inner.style) }}
          attributes={{ inner: props.attributes?.inner }}
        />
      </div>
    </OptionalPortal>
  );
}

DropzoneFullScreen.classes = {
  root: stableClass("DropzoneFullScreen", "root"),
  dropzone: stableClass("DropzoneFullScreen", "dropzone"),
  inner: stableClass("DropzoneFullScreen", "inner"),
};
DropzoneFullScreen.extend = extend<DropzoneFullScreenProps>;
DropzoneFullScreen.withProps = withProps(DropzoneFullScreen);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DropzoneFullScreen: DropzoneFullScreenProps;
  }
}
