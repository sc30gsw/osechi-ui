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
import { placeInside, selectsText } from "#/src/internal-pressed-control.ts";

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
const safeArea = "(env(safe-area-inset-top, 0px) + env(safe-area-inset-bottom, 0px))";

const styles = stylex.create({
  root: {
    backgroundColor: { default: null, [beforeItIsMeasured]: "var(--expanding-status-ground)" },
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
    top: { default: 0, [atTheBottom]: "auto" },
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

type CardEvent<E extends Event> = E & { readonly currentTarget: HTMLElement };

const defaults = defaultsOf<ExpandingStatusDetailsProps>("ExpandingStatusDetails")({});

export function ExpandingStatusDetails(rawProps: ExpandingStatusDetailsProps) {
  const props = withDefaults(defaults, rawProps);
  const status = useExpandingStatus("ExpandingStatus.Details");
  status.measures.holdCard();
  let startedOnAControl = false;
  const { root } = status.behaviour.bind(
    createParts("ExpandingStatusDetails", styles, props, {
      keep: ["children"],
      mod: status.state,
      fallback: {
        role: () => "region",
        "aria-labelledby": () => (props["aria-label"] ? undefined : status.target.current()),
      },
      carried: status.carried({ root: "details" }),
    }),
    {
      root: {
        slot: "panel",
        props: () => ({ keepMounted: true }),
        own: {
          ref: status.measures.setDetails,
          onPointerDown: (event: CardEvent<PointerEvent>) => {
            startedOnAControl = placeInside(event, event.currentTarget) === "control";
          },
          onClick: (event: CardEvent<MouseEvent>) => {
            const slidOffAControl = startedOnAControl;
            startedOnAControl = false;
            if (slidOffAControl || event.defaultPrevented) return;
            const card = event.currentTarget;
            if (placeInside(event, card) === "card" && !selectsText(card)) status.ask("card-press");
          },
          onKeyDown: (event: CardEvent<KeyboardEvent>) => {
            if (placeInside(event, event.currentTarget) !== undefined)
              status.answersEscape(event, "escape-inside");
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
