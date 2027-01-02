import { createIntersection } from "@osechi/primitives";
import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, Show } from "solid-js";
import { agentRef } from "#/src/agent-fields.ts";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import { sizeOf } from "#/src/create-floating.ts";
import { createDirection } from "#/src/direction.tsx";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { useTour } from "#/src/tour-context.ts";
import { createMeasured, restingBoxOf } from "#/src/tour-measure.ts";
import { beaconPlaceOf } from "#/src/tour-placement.ts";
import { createTargetElement, type TourTarget } from "#/src/tour-target.ts";
import { createPersistentLayer } from "#/src/tour-top-layer.ts";

const dotSize = "var(--tour-beacon-size, 0.75rem)";
const color = "var(--tour-beacon-color, var(--tour-color))";
const finger = "@media (pointer: coarse)";

const pulse = stylex.keyframes({
  "0%": { opacity: 0.3, transform: "scale(0.8)" },
  "50%": { opacity: 0, transform: "scale(1)" },
  "100%": { opacity: 0.3, transform: "scale(0.8)" },
});

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    appearance: "none",
    backgroundColor: {
      default: color,
      "@media (forced-colors: active)": "CanvasText",
    },
    borderRadius: "50%",
    borderStyle: "none",
    borderWidth: 0,
    boxShadow: `0 0 0 0.125rem ${tokens["--osechi-color-body"]}`,
    boxSizing: "border-box",
    cursor: tokens["--osechi-cursor-type"],
    fontFamily: tokens["--osechi-font-family"],
    height: dotSize,
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    padding: 0,
    pointerEvents: "auto",
    position: "fixed",
    touchAction: "manipulation",
    transform: {
      default: null,
      ":active": "scale(0.9)",
    },
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: {
      default: "transform",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    width: dotSize,
    "::after": {
      content: '""',
      inset: {
        default: `min(0px, calc((${dotSize} - 1.5rem) / 2))`,
        [finger]: `min(0px, calc((${dotSize} - 2.75rem) / 2))`,
      },
      position: "absolute",
    },
  },
  beaconPulse: {
    animationDuration: "1.5s",
    animationIterationCount: "infinite",
    animationName: {
      default: pulse,
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    animationTimingFunction: "ease-in-out",
    backgroundColor: color,
    borderRadius: "50%",
    inset: `calc(${dotSize} * -0.35)`,
    opacity: 0.3,
    pointerEvents: "none",
    position: "absolute",
  },
});

export type TourBeaconProps = ElementProps<
  "button",
  typeof styles,
  {
    /** The element the beacon is beside: the element itself or a selector for the first element that matches it. There is no beacon until it is on the page. */
    target?: TourTarget;
    children?: never;
    type?: never;
  }
>;

const defaults = defaultsOf<TourBeaconProps>("TourBeacon")({});

const besideTheTarget = {
  position: "right-start",
  offset: { mainAxis: 8, crossAxis: 0 },
} as const;
const onTheCorner = { position: "top-end", offset: { mainAxis: -4, crossAxis: -4 } } as const;

const pastTheWindow = { rootMargin: "1000000px", threshold: [0, 1e-6] };

export function TourBeacon(rawProps: TourBeaconProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const tour = useTour("Tour.Beacon");
  const direction = createDirection().dir;
  const target = createTargetElement(() => props.target);
  createEffect(target, (element) => element && tour.addBeaconTarget(element));
  const [button, setButton] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const place = createMeasured(() => {
    const [element, about, towards] = [button(), target(), direction()];
    if (element === undefined || about === undefined) return undefined;
    const boxOfTarget = restingBoxOf(about);
    return () =>
      beaconPlaceOf(tour.stage.placedBy === "app" ? besideTheTarget : onTheCorner, {
        anchor: boxOfTarget(),
        size: sizeOf(element),
        direction: towards,
      });
  });
  const shownPart = createIntersection(() => ({
    ...pastTheWindow,
    root: target()?.ownerDocument,
  }));
  createEffect(target, (element) => {
    if (element !== undefined) shownPart.ref(element);
  });
  const isClipped = createMemo(() => shownPart.entry()?.intersectionRatio === 0);
  let hadFocus = false;
  createEffect(
    () => ({ element: button(), clipped: isClipped() }),
    ({ element, clipped }) => {
      const focused = document.activeElement;
      if (!clipped && hadFocus && focused === document.body) {
        element?.focus({ preventScroll: true });
      }
      hadFocus = clipped && focused === element;
    },
  );
  const persistentLayer = createPersistentLayer();
  const pressedByAgent = agentRef("button", {});
  const { root, part } = createParts("TourBeacon", styles, props, {
    keep: ["target", "ref"],
    fallback: { "aria-label": () => tour.labels().beacon },
    carried: tour.carried({ root: "beacon", beaconPulse: "beaconPulse" }),
    winningStyle: () => {
      const placed = place();
      return {
        ...(placed && { position: "fixed", left: `${placed.x}px`, top: `${placed.y}px` }),
        ...(isClipped() && { visibility: "hidden" }),
      };
    },
  });
  const pulsing = part("beaconPulse");
  return (
    <Show when={target()}>
      <button
        {...root}
        {...buttonAttributes({ component: "button" }, undefined)}
        ref={[props.ref, persistentLayer, setButton, pressedByAgent]}
      >
        <span {...pulsing} />
      </button>
    </Show>
  );
}

TourBeacon.classes = {
  root: stableClass("TourBeacon", "root"),
  beaconPulse: stableClass("TourBeacon", "beaconPulse"),
};
TourBeacon.extend = extend<TourBeaconProps>;
TourBeacon.withProps = withProps(TourBeacon);
