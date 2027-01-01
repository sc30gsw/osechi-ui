import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { expandingStatusLook } from "#/src/expanding-status-look.stylex.ts";
import { useExpandingStatus } from "#/src/internal-expanding-status-context.ts";
import { isInside, isPressOfAControl, selectsText } from "#/src/internal-pressed-control.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    ExpandingStatusDetails: ExpandingStatusDetailsProps;
  }
}

const beforeItIsMeasured = ":not([data-measured])[data-open]";
const atTheBottom = '[data-position="bottom"]';
const atAnEdge = ':is([data-position="top"], [data-position="bottom"])';
const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const aroundTheCard = `2 * ${tokens["--osechi-spacing-sm"]}`;
const safeArea = "env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)";

const styles = stylex.create({
  root: {
    backgroundColor: { default: null, [beforeItIsMeasured]: expandingStatusLook.ground },
    borderRadius: { default: null, [beforeItIsMeasured]: expandingStatusLook.cardRadius },
    bottom: { default: null, [atTheBottom]: 0 },
    boxShadow: { default: null, [beforeItIsMeasured]: tokens["--osechi-shadow-md"] },
    boxSizing: "border-box",
    left: "50%",
    maxHeight: { default: null, [atAnEdge]: `calc(100dvh - ${aroundTheCard} - ${safeArea})` },
    maxWidth: "min(24rem, calc(100vw - 1rem))",
    opacity: { default: 1, ":is(:not([data-open]), [data-starting-style])": 0 },
    overflowWrap: "break-word",
    overflowY: { default: null, [atAnEdge]: "auto" },
    padding: tokens["--osechi-spacing-md"],
    position: "absolute",
    top: { default: 0, [atTheBottom]: null },
    transitionDuration: {
      default: "var(--expanding-status-duration)",
      ":not([data-open])": "calc(var(--expanding-status-duration) * 0.4)",
      [reducedMotion]: tokens["--osechi-duration-fast"],
    },
    transitionProperty: "opacity",
    transitionTimingFunction: tokens["--osechi-ease-out"],
    translate: "-50%",
    width: "max-content",
  },
});

/** The card: a region with the name of `ExpandingStatus.Target` unless it has an `aria-label`. */
export type ExpandingStatusDetailsProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<ExpandingStatusDetailsProps>("ExpandingStatusDetails")({});

export function ExpandingStatusDetails(rawProps: ExpandingStatusDetailsProps) {
  const props = withDefaults(defaults, rawProps);
  const status = useExpandingStatus("ExpandingStatus.Details");
  status.holdCard();
  let card: HTMLElement | undefined;
  let startedOnAControl = false;
  const { root } = status.behaviour.bind(
    createParts("ExpandingStatusDetails", styles, props, {
      keep: ["children"],
      mod: status.state,
      fallback: {
        role: () => "region",
        "aria-labelledby": () => (props["aria-label"] ? undefined : status.targetId()),
      },
      carried: status.carried({ root: "details" }),
    }),
    {
      root: {
        slot: "panel",
        props: () => ({ keepMounted: true }),
        own: {
          ref: (element: HTMLElement) => {
            card = element;
            status.setDetails(element);
          },
          onPointerDown: (event: PointerEvent) => {
            startedOnAControl = card !== undefined && isPressOfAControl(event, card);
          },
          onClick: (event: MouseEvent) => {
            const slidOffAControl = startedOnAControl;
            startedOnAControl = false;
            if (card === undefined || !isInside(event, card) || event.defaultPrevented) return;
            if (slidOffAControl || isPressOfAControl(event, card) || selectsText(card)) return;
            status.ask("card-press");
          },
          onKeyDown: (event: KeyboardEvent) => {
            if (card !== undefined && isInside(event, card)) {
              status.answersEscape(event, "escape-inside");
            }
          },
        },
      },
    },
  );
  return (
    <div {...root} inert={!status.opened() || (props.inert ?? false) !== false}>
      {props.children}
    </div>
  );
}

ExpandingStatusDetails.classes = { root: stableClass("ExpandingStatusDetails", "root") };
ExpandingStatusDetails.extend = extend<ExpandingStatusDetailsProps>;
ExpandingStatusDetails.withProps = withProps(ExpandingStatusDetails);
