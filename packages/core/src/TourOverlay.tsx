import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createUniqueId, merge, Show } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { declarable } from "#/src/css-syntax.ts";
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
import { holeAround, lineAround, pathAround, type TourTargetRect } from "#/src/tour-hole.ts";
import { holeLine } from "#/src/tour-hole.stylex.ts";
import { createPersistentLayer } from "#/src/tour-top-layer.ts";
import { createTransition } from "#/src/transition.tsx";

const styles = stylex.create({
  root: {
    fill: "var(--tour-overlay-color, rgb(0 0 0 / 0.5))",
    inset: 0,
    pointerEvents: {
      default: "auto",
      "[data-with-overlay-interaction]": "none",
    },
    position: "fixed",
    stroke: {
      default: `color-mix(in oklab, ${tokens["--osechi-color-border"]} ${holeLine["--osechic-tour-hole-line"]}, transparent)`,
      "@media (forced-colors: active)": "CanvasText",
    },
    strokeWidth: 0,
  },
  spotlight: {},
});

export type TourOverlayProps = ElementProps<
  "svg",
  typeof styles,
  {
    /** Where the target is in the window, which leaves a hole there. Without it the overlay has none. */
    targetRect?: TourTargetRect | null;
    /** The colour of the overlay: any CSS colour, `overlayColor` of the tour unless given. */
    color?: string;
    /** Lets presses through the hole to the target, as `withOverlayInteraction` of the tour does. */
    withInteraction?: boolean;
    children?: never;
  }
>;

const defaults = defaultsOf<TourOverlayProps>("TourOverlay")({});

export function TourOverlay(rawProps: TourOverlayProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const tour = useTour("Tour.Overlay");
  const maskId = createUniqueId();
  const isOpenInTheHole = () => props.withInteraction === true || tour.withInteraction();
  const hole = () => {
    const { padding, radius } = tour.hole();
    return props.targetRect ? holeAround(props.targetRect, padding, radius) : undefined;
  };
  const fade = createTransition(
    merge({ transition: "fade" } as const, () => tour.stage.timing(), {
      get mounted() {
        return tour.stage.placedBy === "app" || tour.isOpen();
      },
    }),
  );
  const persistentLayer = createPersistentLayer();
  const { root, part } = createParts("TourOverlay", styles, props, {
    keep: ["targetRect", "color", "withInteraction", "ref"],
    fallback: { role: () => "presentation" },
    mod: () => ({ withOverlayInteraction: isOpenInTheHole() }),
    carried: tour.carried({ root: "overlay", spotlight: "spotlight" }),
    winningStyle: () => ({ ...fade.style(), fill: declarable(props.color) }),
  });
  const sliding = () => {
    const slides = tour.stage.slides();
    return slides === undefined ? undefined : { style: { transition: "all 150ms ease" } };
  };
  const spotlight = part("spotlight", () => sliding());
  const spotlightLine = part("spotlight", () => sliding());
  return (
    <Show when={tour.withOverlay() && fade.isMounted()}>
      <svg
        width="100%"
        height="100%"
        {...root}
        ref={[props.ref, persistentLayer]}
        onMouseDown={(event) => {
          event.preventDefault();
          callHandler(props.onMouseDown, event);
        }}
        onClick={(event) => {
          if (tour.closeOnOverlayClick()) tour.close();
          callHandler(props.onClick, event);
        }}
      >
        <defs>
          <mask id={maskId}>
            <rect width="100%" height="100%" fill="white" />
            <Show when={hole()}>
              {(at) => (
                <rect
                  x={at().x}
                  y={at().y}
                  width={at().width}
                  height={at().height}
                  rx={at().radius}
                  fill="black"
                  {...spotlight}
                />
              )}
            </Show>
          </mask>
        </defs>
        <rect width="100%" height="100%" mask={`url(#${maskId})`} />
        <Show when={hole()}>
          {(at) => (
            <rect
              {...lineAround(at())}
              fill="none"
              stroke-width="1"
              pointer-events="none"
              {...spotlightLine}
            />
          )}
        </Show>
        <Show when={isOpenInTheHole()}>
          <path
            d={pathAround(hole())}
            fill="transparent"
            fill-rule="evenodd"
            pointer-events="fill"
          />
        </Show>
      </svg>
    </Show>
  );
}

TourOverlay.classes = {
  root: stableClass("TourOverlay", "root"),
  spotlight: stableClass("TourOverlay", "spotlight"),
};
TourOverlay.extend = extend<TourOverlayProps>;
TourOverlay.withProps = withProps(TourOverlay);
