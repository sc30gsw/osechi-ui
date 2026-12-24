import * as stylex from "@stylexjs/stylex";
import { merge, Show } from "solid-js";
import { Loader, type LoaderProps } from "#/src/Loader.tsx";
import { loadingOverlayVariables } from "#/src/LoadingOverlay.variables.ts";
import { Overlay, type OverlayProps } from "#/src/Overlay.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { createTransition, type TransitionProps } from "#/src/transition.tsx";

const styles = stylex.create({
  root: {
    "--lo-z-index": "400",
    alignItems: "center",
    display: "flex",
    inset: 0,
    justifyContent: "center",
    overflow: "hidden",
    position: "absolute",
    zIndex: "var(--lo-z-index)",
  },
  loader: {
    display: "flex",
    position: "relative",
    zIndex: "calc(var(--lo-z-index) + 1)",
  },
  overlay: {
    inset: 0,
    position: "absolute",
    zIndex: "var(--lo-z-index)",
  },
});

type TransitionCallbacks = "onEnter" | "onEntered" | "onExit" | "onExited";

export type LoadingOverlayProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Shows the overlay and its loader over the nearest positioned ancestor. What they cover can still take keyboard focus. */
    visible?: boolean;
    /** `--lo-z-index` on the root, 400 unless given. The loader is one above it. */
    zIndex?: VariableProp<typeof loadingOverlayVariables, "lo-z-index", number | string>;
    /** The props of the `Loader`. Its `children` replace the loader with content of your own. */
    loaderProps?: LoaderProps;
    /** The props of the `Overlay`, whose `backgroundOpacity` is 0.75 and whose `color` is the surface colour of the scheme unless given. A `zIndex` here does nothing: the `overlay` part takes the one of `LoadingOverlay`. */
    overlayProps?: OverlayProps;
    /** Takes none: give your own content as the `children` of `loaderProps`. */
    children?: never;
    /** How the overlay enters and leaves, `{ transition: "fade", duration: 0 }` unless given. An object without a `duration` takes 250 milliseconds. */
    transitionProps?: Partial<Omit<TransitionProps, "mounted" | "children" | TransitionCallbacks>>;
    /** Called as the overlay starts to enter. */
    onEnter?: () => void;
    /** Called once the overlay has entered. */
    onEntered?: () => void;
    /** Called as the overlay starts to leave. */
    onExit?: () => void;
    /** Called once the overlay has left. */
    onExited?: () => void;
  }
>;

const defaults = defaultsOf<LoadingOverlayProps>(loadingOverlayVariables)({});

const defaultTransition = {
  transition: "fade",
  duration: 0,
} as const satisfies LoadingOverlayProps["transitionProps"];

const DimmingOverlay = Overlay.withProps({ backgroundOpacity: 0.75 });

export function LoadingOverlay(rawProps: LoadingOverlayProps) {
  const props = withDefaults(defaults, rawProps);
  const transition = createTransition(
    merge(() => props.transitionProps ?? defaultTransition, {
      get mounted() {
        return Boolean(props.visible);
      },
      get onEnter() {
        return props.onEnter;
      },
      get onEntered() {
        return props.onEntered;
      },
      get onExit() {
        return props.onExit;
      },
      get onExited() {
        return props.onExited;
      },
    }),
  );
  const { root, part } = createParts(loadingOverlayVariables, styles, props, {
    keep: [
      "children",
      "visible",
      "loaderProps",
      "overlayProps",
      "transitionProps",
      "onEnter",
      "onEntered",
      "onExit",
      "onExited",
    ],
    variables: { "lo-z-index": "zIndex" },
    hiddenByStyle: transition.isExited,
    winningStyle: transition.style,
  });
  return (
    <Show when={transition.isMounted()}>
      <div {...root}>
        <div {...part("loader")}>
          <Loader unstyled={props.unstyled} {...props.loaderProps} />
        </div>
        <div {...part("overlay")}>
          <DimmingOverlay
            unstyled={props.unstyled}
            {...props.overlayProps}
            color={props.overlayProps?.color || tokens["--osechi-color-surface"]}
          />
        </div>
      </div>
    </Show>
  );
}

LoadingOverlay.classes = {
  root: stableClass("LoadingOverlay", "root"),
  loader: stableClass("LoadingOverlay", "loader"),
  overlay: stableClass("LoadingOverlay", "overlay"),
};
LoadingOverlay.extend = extend<LoadingOverlayProps>;
LoadingOverlay.withProps = withProps(LoadingOverlay);
