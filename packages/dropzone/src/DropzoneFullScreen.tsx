import { OptionalPortal, type PortalProps } from "@osechi/core";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  useTheme,
  type VariableProp,
  withDefaults,
  withProps,
  rootVariablesOf,
  varsResolverOf,
} from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { omit } from "solid-js";
import { dropzoneFullScreenVariables } from "#/src/DropzoneFullScreen.variables.ts";
import { Dropzone } from "#/src/Dropzone.tsx";
import { DropzoneCarrier } from "#/src/internal-dropzone-context.ts";
import {
  dropzoneOwnKeys,
  type DropzoneOwnProps,
  isDropzoneOwnKey,
} from "#/src/internal-dropzone-props.ts";
import { createFilesOverPage } from "#/src/internal-full-screen.ts";

const styles = stylex.create({
  root: {
    backgroundColor: tokens["--osechi-color-body"],
    boxSizing: "border-box",
    display: "grid",
    inset: 0,
    padding: tokens["--osechi-spacing-xs"],
    position: "fixed",
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: {
      default: "opacity, visibility",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: "ease",
    zIndex: "var(--dropzone-full-screen-z-index)",
  },
});

export type DropzoneFullScreenProps = ElementProps<
  "div",
  typeof styles,
  DropzoneOwnProps & {
    /** Shows while files are dragged over the page. */
    active?: boolean;
    /** `--dropzone-full-screen-z-index` on the root. */
    zIndex?: VariableProp<
      typeof dropzoneFullScreenVariables,
      "dropzone-full-screen-z-index",
      number | string
    >;
    /** Renders in a `Portal`. */
    withinPortal?: boolean;
    /** The props of that `Portal`. */
    portalProps?: Omit<PortalProps, "children">;
  },
  "dropzone" | "inner" | "progressWrapper" | "progress"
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

const rootVariables = rootVariablesOf(dropzoneFullScreenVariables, defaults, {
  variables: { "dropzone-full-screen-z-index": "zIndex" },
});

export function DropzoneFullScreen(rawProps: DropzoneFullScreenProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const shows = createFilesOverPage(() => props.active);
  const theme = useTheme();
  const { root, part } = createParts(dropzoneFullScreenVariables, styles, props, {
    forwards: "dropzone",
    keep: [
      ...dropzoneOwnKeys,
      "variant",
      "radius",
      "children",
      "active",
      "withinPortal",
      "portalProps",
    ],
    ...rootVariables,
    winningStyle: () => (shows() ? {} : hidden),
  });
  const carried = carrierOf("DropzoneFullScreen", props, theme, { passesUnstyled: true })({
    root: "dropzone",
    inner: "inner",
    progressWrapper: "progressWrapper",
    progress: "progress",
  });
  return (
    <OptionalPortal {...props.portalProps} withinPortal={props.withinPortal}>
      <div {...root}>
        <DropzoneCarrier value={carried}>
          <Dropzone
            {...part("dropzone")}
            {...omit(props, (key) => !isDropzoneOwnKey(key))}
            onDrop={props.onDrop}
            variant={props.variant}
            radius={props.radius}
            unstyled={props.unstyled}
          >
            {props.children}
          </Dropzone>
        </DropzoneCarrier>
      </div>
    </OptionalPortal>
  );
}

DropzoneFullScreen.classes = {
  root: stableClass("DropzoneFullScreen", "root"),
  dropzone: stableClass("DropzoneFullScreen", "dropzone"),
  inner: stableClass("DropzoneFullScreen", "inner"),
  progressWrapper: stableClass("DropzoneFullScreen", "progressWrapper"),
  progress: stableClass("DropzoneFullScreen", "progress"),
};
DropzoneFullScreen.varsResolver = varsResolverOf(
  dropzoneFullScreenVariables,
  defaults,
  rootVariables,
);
DropzoneFullScreen.extend = extend<DropzoneFullScreenProps>;
DropzoneFullScreen.withProps = withProps(DropzoneFullScreen);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DropzoneFullScreen: DropzoneFullScreenProps;
  }
}
