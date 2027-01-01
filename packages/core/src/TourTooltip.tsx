import * as stylex from "@stylexjs/stylex";
import { createFocusTrap } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, merge, Show } from "solid-js";
import { sizeOf } from "#/src/create-floating.ts";
import { layerTransitionWith } from "#/src/create-layer-motion.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { createDirection } from "#/src/direction.tsx";
import type { FloatingPosition } from "#/src/floating-position.ts";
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
import { defaultTourTransition, type TourTransitionProps } from "#/src/tour-base.ts";
import { useTour } from "#/src/tour-context.ts";
import { createMeasured, restingBoxOf } from "#/src/tour-measure.ts";
import { tooltipPlaceOf } from "#/src/tour-placement.ts";
import { createPersistentLayer } from "#/src/tour-top-layer.ts";
import { createTransition } from "#/src/transition.tsx";

const forcedColors = "@media (forced-colors: active)";
const edge = "0.0625rem solid CanvasText";

const styles = stylex.create({
  root: {
    backgroundColor: tokens["--osechi-color-overlay"],
    borderRadius: `var(--tour-tooltip-radius, var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-3xl"]})))`,
    boxShadow: `var(--tour-tooltip-shadow, ${tokens["--osechi-shadow-md"]})`,
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    maxHeight: "calc(100% - 1rem)",
    maxWidth: "calc(100% - 1rem)",
    outline: {
      default: null,
      ":focus": { default: "none", [forcedColors]: edge },
      [forcedColors]: edge,
    },
    overflowY: "auto",
    padding: tokens["--osechi-spacing-md"],
    pointerEvents: "auto",
    position: "fixed",
  },
});

export type TourTooltipProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The element the tooltip is beside. Without it the tooltip is in the middle of the window. */
    targetElement?: HTMLElement | null;
    /** The side of the target the tooltip is on, `bottom` unless given, and the end it lines up with. `left` and `right` change sides in a right-to-left `DirectionProvider`. */
    position?: FloatingPosition;
    /** Shows the tooltip. */
    mounted?: boolean;
    /** Each value given here takes the place of the same one in the `transitionProps` of the tour. */
    transitionProps?: TourTransitionProps;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<TourTooltipProps>("TourTooltip")({
  position: "bottom",
  mounted: false,
});

const slideEase = "cubic-bezier(0.16, 1, 0.3, 1)";

function sliding(
  place: JSX.CSSProperties,
  style: JSX.CSSProperties,
  duration: number,
): JSX.CSSProperties {
  const property = style["transition-property"];
  const own = typeof property === "string" ? property.split(/\s*,\s*/) : [];
  const moved = Object.keys(place);
  const each = (ownValue: unknown, value: string) =>
    [...own.map(() => ownValue), ...moved.map(() => value)].join(", ");
  return {
    "transition-property": [...own, ...moved].join(", "),
    "transition-duration": each(style["transition-duration"], `${duration}ms`),
    "transition-timing-function": each(style["transition-timing-function"], slideEase),
  };
}

export function TourTooltip(rawProps: TourTooltipProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const tour = useTour("Tour.Tooltip");
  const direction = createDirection().dir;
  const [drawn, setDrawn] = createSignal<HTMLElement | undefined>(undefined, { ownedWrite: true });
  const target = () => props.targetElement ?? undefined;

  const isMounted = createMemo(() => props.mounted);
  createEffect(
    () => ({ mounted: isMounted(), element: target() }),
    ({ mounted, element }) => (mounted ? tour.addTooltipTarget(element) : undefined),
  );

  const transition = createTransition(
    merge(
      () => layerTransitionWith(defaultTourTransition, tour.transition(), props.transitionProps),
      {
        get mounted() {
          return props.mounted;
        },
      },
    ),
  );

  const panel = () => (transition.isMounted() ? drawn() : undefined);

  const holdsFocus = () =>
    props.mounted && tour.mode() === "guided" && tour.withOverlay() && !tour.withInteraction();
  const trap = createFocusTrap(holdsFocus);
  createEffect(
    createMemo(() => (props.mounted && !holdsFocus() ? panel() : undefined)),
    (element) => {
      if (element === undefined) return;
      const before = document.activeElement;
      const soon = setTimeout(() => {
        const hasMoved = document.activeElement !== before;
        if (!hasMoved && !element.contains(before)) element.focus({ preventScroll: true });
      });
      return () => clearTimeout(soon);
    },
  );
  createEffect(
    () => ({ element: props.mounted ? panel() : undefined, step: tour.step() }),
    ({ element }) => {
      const focused = document.activeElement;
      if (focused === null || focused === document.body) element?.focus({ preventScroll: true });
    },
    { defer: true },
  );

  const place = createMeasured(() => {
    const element = panel();
    if (element === undefined) return undefined;
    const about = target();
    const boxOfTarget = about && restingBoxOf(about);
    const position = tour.stage.position() ?? props.position;
    const towards = direction();
    return () =>
      tooltipPlaceOf({
        anchor: boxOfTarget?.(),
        size: sizeOf(element),
        position,
        direction: towards,
      });
  });

  const persistentLayer = createPersistentLayer();
  const { root } = createParts("TourTooltip", styles, props, {
    keep: ["targetElement", "position", "mounted", "transitionProps", "children", "ref"],
    mod: () => ({ autofocus: true, centered: !target() }),
    fallback: {
      role: () => "dialog",
      "aria-labelledby": () => tour.title.current(),
      "aria-label": () => {
        const title = tour.title.current();
        return title === undefined
          ? tour.labels().stepCounter(tour.step() + 1, tour.stepsCount())
          : undefined;
      },
      "aria-describedby": () => tour.body.current(),
    },
    carried: tour.carried({ root: "tooltip" }),
    winningStyle: () => {
      const slides = tour.stage.slides();
      const style = transition.style();
      const placed = place();
      if (placed === undefined) return style;
      const at = { left: `${placed.x}px`, top: `${placed.y}px` };
      return {
        position: "fixed",
        ...at,
        ...style,
        ...(slides === undefined ? undefined : sliding(at, style, slides)),
      };
    },
  });
  return (
    <Show when={transition.isMounted()}>
      <div
        tabindex={-1}
        {...root}
        ref={[props.ref, trap, persistentLayer, setDrawn, tour.setTooltip]}
      >
        {props.children}
      </div>
    </Show>
  );
}

TourTooltip.classes = { root: stableClass("TourTooltip", "root") };
TourTooltip.extend = extend<TourTooltipProps>;
TourTooltip.withProps = withProps(TourTooltip);
