import * as stylex from "@stylexjs/stylex";
import { createMemo, merge, Show } from "solid-js";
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
import { VisuallyHidden } from "#/src/VisuallyHidden.tsx";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--lo-z-index": "400",
    alignItems: "center",
    borderRadius: "inherit",
    boxSizing: "border-box",
    display: "flex",
    inset: 0,
    justifyContent: "center",
    overflow: "hidden",
    position: "absolute",
    zIndex: "var(--lo-z-index)",
  },
  loader: {
    position: "relative",
    zIndex: "calc(var(--lo-z-index) + 1)",
  },
  overlay: {},
});

type TransitionCallbacks = "onEnter" | "onEntered" | "onExit" | "onExited";

export type LoadingOverlayProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Shows the overlay and its loader over the nearest positioned ancestor. What they cover can still take keyboard focus. */
    visible?: boolean;
    /** What a screen reader hears while the overlay is there, "Loading" unless given. It is not seen. Give `""` when the `children` of `loaderProps` say it. */
    loadingLabel?: string;
    /** `--lo-z-index` on the root, 400 unless given. The loader is one above it. */
    zIndex?: VariableProp<typeof loadingOverlayVariables, "lo-z-index", number | string>;
    /** The props of the `Loader`, which has no role or name unless given here: the overlay is the `status`, and `loadingLabel` its text. Its `children` replace the loader with content of your own. */
    loaderProps?: LoaderProps;
    /** The props of the `Overlay`, whose `backgroundOpacity` is 0.75 and whose `color` is the surface colour of the scheme unless given. An undefined `backgroundOpacity` gives the `Overlay`'s own 0.6. A `zIndex` or `unstyled` here does nothing: the overlay takes those of `LoadingOverlay`. */
    overlayProps?: OverlayProps;
    /** Takes none: give your own content as the `children` of `loaderProps`. */
    children?: never;
    /** How the overlay enters and leaves, fading in over 150 milliseconds and out over 100 unless given. An object without a `duration` takes 250 milliseconds. */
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

const defaults = defaultsOf<LoadingOverlayProps>(loadingOverlayVariables)({
  loadingLabel: "Loading",
});

const defaultTransition = {
  transition: { in: {}, out: { opacity: "0" }, transitionProperty: "opacity" },
  duration: 150,
  exitDuration: 100,
} as const satisfies LoadingOverlayProps["transitionProps"];

const rootVariables = rootVariablesOf(loadingOverlayVariables, defaults, {
  variables: { "lo-z-index": "zIndex" },
});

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
      "loadingLabel",
      "loaderProps",
      "overlayProps",
      "transitionProps",
      "onEnter",
      "onEntered",
      "onExit",
      "onExited",
    ],
    drawnByComponents: ["loader", "overlay"],
    own: { role: "status" },
    ...rootVariables,
    hiddenByStyle: transition.isExited,
    winningStyle: transition.style,
  });
  return (
    <Show when={transition.isMounted()}>
      {(_showCallsOnlyWithAParameter) => {
        const overlayProps = createMemo(() => props.overlayProps, { lazy: true });
        return (
          <div {...root}>
            <VisuallyHidden>{props.loadingLabel}</VisuallyHidden>
            <Loader
              role="presentation"
              unstyled={props.unstyled}
              {...part("loader", () => props.loaderProps)}
            />
            <Overlay
              backgroundOpacity={0.75}
              {...part("overlay", () => overlayProps())}
              color={overlayProps()?.color || tokens["--osechi-color-surface"]}
              unstyled={props.unstyled}
              zIndex="var(--lo-z-index)"
            />
          </div>
        );
      }}
    </Show>
  );
}

LoadingOverlay.classes = {
  root: stableClass("LoadingOverlay", "root"),
  loader: stableClass("LoadingOverlay", "loader"),
  overlay: stableClass("LoadingOverlay", "overlay"),
};
LoadingOverlay.varsResolver = varsResolverOf(loadingOverlayVariables, defaults, rootVariables);
LoadingOverlay.extend = extend<LoadingOverlayProps>;
LoadingOverlay.withProps = withProps(LoadingOverlay);
