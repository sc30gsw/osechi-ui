import {
  answerEscape,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  isEscapeAnswered,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useExpandingStatus } from "#/src/internal-expanding-status-context.ts";
import { isPressOfAControl, selectsText } from "#/src/internal-pressed-control.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    ExpandingStatusDetails: ExpandingStatusDetailsProps;
  }
}

const measured = "[data-measured]";
const atTheBottom = '[data-position="bottom"]';
const atAnEdge = ':is([data-position="top"], [data-position="bottom"])';
const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const aroundTheCard = `2 * ${tokens["--osechi-spacing-sm"]}`;
const safeArea = "env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)";

const styles = stylex.create({
  root: {
    bottom: { default: null, [`${measured}${atTheBottom}`]: 0 },
    boxSizing: "border-box",
    left: { default: null, [measured]: "50%" },
    maxHeight: { default: null, [atAnEdge]: `calc(100dvh - ${aroundTheCard} - ${safeArea})` },
    maxWidth: "min(24rem, calc(100vw - 1rem))",
    opacity: { default: 1, ":is(:not([data-open]), [data-starting-style])": 0 },
    overflowWrap: "break-word",
    overflowY: { default: null, [atAnEdge]: "auto" },
    padding: tokens["--osechi-spacing-md"],
    position: { default: "relative", [measured]: "absolute" },
    top: { default: null, [`${measured}:not(${atTheBottom})`]: 0 },
    transitionDuration: {
      default: "var(--expanding-status-duration)",
      ":not([data-open])": "calc(var(--expanding-status-duration) * 0.4)",
      [reducedMotion]: tokens["--osechi-duration-fast"],
    },
    transitionProperty: "opacity",
    transitionTimingFunction: tokens["--osechi-ease-out"],
    translate: { default: null, [measured]: "-50%" },
    width: "max-content",
  },
});

/** The card: a region named by the short content unless it has an `aria-label`. */
export type ExpandingStatusDetailsProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<ExpandingStatusDetailsProps>("ExpandingStatusDetails")({});

export function ExpandingStatusDetails(rawProps: ExpandingStatusDetailsProps) {
  const props = withDefaults(defaults, rawProps);
  const status = useExpandingStatus("ExpandingStatus.Details");
  let card: HTMLElement | undefined;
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
          onClick: (event: MouseEvent) => {
            if (
              card === undefined ||
              event.defaultPrevented ||
              isPressOfAControl(event, card) ||
              selectsText(card)
            )
              return;
            status.ask("card-press");
          },
          onKeyDown: (event: KeyboardEvent) => {
            if (event.key !== "Escape" || event.isComposing) return;
            if (event.defaultPrevented || isEscapeAnswered(event)) return;
            if (status.ask("escape-inside")) answerEscape(event);
          },
        },
      },
    },
  );
  return (
    <div {...root} inert={!status.opened()}>
      {props.children}
    </div>
  );
}

ExpandingStatusDetails.classes = { root: stableClass("ExpandingStatusDetails", "root") };
ExpandingStatusDetails.extend = extend<ExpandingStatusDetailsProps>;
ExpandingStatusDetails.withProps = withProps(ExpandingStatusDetails);
