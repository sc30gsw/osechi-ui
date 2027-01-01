import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { OptionalPortal } from "#/src/optional-portal.tsx";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";
import {
  createTourBase,
  type TourPart,
  tourSharedDefaults,
  tourSharedPropNames,
  type TourSharedProps,
  type TourTransitionProps,
} from "#/src/tour-base.ts";
import { TourContext } from "#/src/tour-context.ts";
import { tourRootLook } from "#/src/tour-root-look.ts";
import { createTopLayer } from "#/src/tour-top-layer.ts";
import { tourRootVariables } from "#/src/TourRoot.variables.ts";

const own = stylex.create({
  root: {},
});

const styles = withSharedLook(tourRootLook, own);

export type TourRootProps = ElementProps<
  "div",
  typeof styles,
  TourSharedProps & {
    /** How many steps the tour has. */
    stepsCount: number;
    /** How each `Tour.Tooltip` enters and leaves: it fades in 200 milliseconds unless given. */
    transitionProps?: TourTransitionProps;
    /** What the tour draws, such as `Tour.Overlay` and `Tour.Tooltip`. It is there only while the tour is `active`. */
    children?: JSX.Element;
  },
  TourPart
>;

const defaults = defaultsOf<TourRootProps>(tourRootVariables)(tourSharedDefaults);

export function TourRoot(rawProps: TourRootProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const base = createTourBase(props, { mode: () => "guided", stepsCount: () => props.stepsCount });
  const setRoot = createTopLayer({
    isShown: () => props.active,
    target: base.target,
    tooltip: base.tooltip,
  });
  const { root } = createParts(tourRootVariables, styles, props, {
    keep: ["children", "ref", "stepsCount", "transitionProps", ...tourSharedPropNames],
    color: { filled: { color: "--tour-color" }, orPrimary: true },
    variables: {
      "tour-z-index": "zIndex",
      "tour-overlay-color": "overlayColor",
      "tour-tooltip-radius": () => undefined,
      "tour-tooltip-shadow": "tooltipShadow",
      "tour-beacon-size": () => undefined,
      "tour-beacon-color": () => undefined,
    },
  });
  return (
    <Show when={props.active}>
      <OptionalPortal {...props.portalProps} withinPortal={props.withinPortal}>
        <div {...root} popover="manual" ref={[props.ref, setRoot]}>
          <TourContext
            value={{
              ...base,
              carried: carrierOf("TourRoot", props, theme, { passesUnstyled: true }),
            }}
          >
            {props.children}
          </TourContext>
        </div>
      </OptionalPortal>
    </Show>
  );
}

TourRoot.classes = {
  root: stableClass("TourRoot", "root"),
  overlay: stableClass("TourRoot", "overlay"),
  spotlight: stableClass("TourRoot", "spotlight"),
  tooltip: stableClass("TourRoot", "tooltip"),
  title: stableClass("TourRoot", "title"),
  body: stableClass("TourRoot", "body"),
  navigation: stableClass("TourRoot", "navigation"),
  navigationButton: stableClass("TourRoot", "navigationButton"),
  stepCounter: stableClass("TourRoot", "stepCounter"),
  closeButton: stableClass("TourRoot", "closeButton"),
  beacon: stableClass("TourRoot", "beacon"),
  beaconPulse: stableClass("TourRoot", "beaconPulse"),
};
TourRoot.extend = extend<TourRootProps>;
TourRoot.withProps = withProps(TourRoot);
