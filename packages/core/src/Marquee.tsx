import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Repeat } from "solid-js";
import { createCopies } from "#/src/marquee-copies.ts";
import { marqueeVariables } from "#/src/Marquee.variables.ts";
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
import { writingDirection } from "#/src/writing-direction.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const across = stylex.keyframes({
  to: { transform: "translateX(calc(var(--marquee-shift) * var(--marquee-toward)))" },
});

const down = stylex.keyframes({ to: { transform: "translateY(var(--marquee-shift))" } });

const vertical = '[data-orientation="vertical"]';
const faded = "[data-fade-edges]";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  root: {
    "--marquee-direction": { default: "row", [vertical]: "column" },
    "--marquee-duration": "100000ms",
    "--marquee-fade-color": tokens["--osechi-color-body"],
    "--marquee-fade-size": "5%",
    "--marquee-gap": tokens["--osechi-spacing-md"],
    "--marquee-name": {
      default: across,
      [vertical]: { default: down, [reducedMotion]: "none" },
      [reducedMotion]: "none",
    },
    "--marquee-play": {
      default: "running",
      "[data-paused]": "paused",
      "[data-pause-on-hover]": {
        default: null,
        ":active": "paused",
        ":focus-within": "paused",
        ":hover": { default: null, "@media (hover: hover)": "paused" },
      },
    },
    "--marquee-run": { default: "normal", "[data-reverse]": "reverse" },
    "--marquee-toward": { default: "1", [`:is(${writingDirection.rightToLeft})`]: "-1" },
    display: "flex",
    flexDirection: "var(--marquee-direction)",
    maxHeight: "100%",
    maxWidth: "100%",
    overflowX: {
      default: "hidden",
      [reducedMotion]: { default: "auto", [vertical]: "hidden" },
    },
    overflowY: {
      default: "hidden",
      [reducedMotion]: { default: "hidden", [vertical]: "auto" },
    },
    position: "relative",
    "::before": {
      backgroundImage: {
        default: "linear-gradient(to right, var(--marquee-fade-color), transparent)",
        [vertical]: "linear-gradient(to bottom, var(--marquee-fade-color), transparent)",
      },
      bottom: { default: 0, [vertical]: "auto" },
      content: { default: null, [faded]: { default: '""', [reducedMotion]: "none" } },
      height: { default: null, [vertical]: "var(--marquee-fade-size)" },
      left: 0,
      pointerEvents: "none",
      position: "absolute",
      right: { default: "auto", [vertical]: 0 },
      top: 0,
      width: { default: "var(--marquee-fade-size)", [vertical]: "auto" },
      zIndex: 1,
    },
    "::after": {
      backgroundImage: {
        default: "linear-gradient(to left, var(--marquee-fade-color), transparent)",
        [vertical]: "linear-gradient(to top, var(--marquee-fade-color), transparent)",
      },
      bottom: 0,
      content: { default: null, [faded]: { default: '""', [reducedMotion]: "none" } },
      height: { default: null, [vertical]: "var(--marquee-fade-size)" },
      left: { default: "auto", [vertical]: 0 },
      pointerEvents: "none",
      position: "absolute",
      right: 0,
      top: { default: 0, [vertical]: "auto" },
      width: { default: "var(--marquee-fade-size)", [vertical]: "auto" },
      zIndex: 1,
    },
  },
  content: {
    "--marquee-shift": "calc((100% + var(--marquee-gap)) / var(--marquee-repeat) * -1)",
    animationDirection: "var(--marquee-run)",
    animationDuration: "var(--marquee-duration)",
    animationIterationCount: "infinite",
    animationName: "var(--marquee-name)",
    animationPlayState: "var(--marquee-play)",
    animationTimingFunction: "linear",
    display: "flex",
    flexDirection: "var(--marquee-direction)",
    flexShrink: 0,
    gap: "var(--marquee-gap)",
  },
  group: {
    display: { default: "flex", "[aria-hidden]": { default: "flex", [reducedMotion]: "none" } },
    flexDirection: "var(--marquee-direction)",
    flexShrink: 0,
    gap: "var(--marquee-gap)",
  },
});

type MarqueeContext = {
  /** How many times the children are drawn now: `repeat`, or more where they do not fill the width. */
  readonly copiesCount: number;
};

export type MarqueeProps = ElementProps<
  "div",
  typeof styles,
  {
    /** What moves. With reduced motion it stays still, is drawn once and scrolls. It is drawn several times, so write it as JSX in place and not as an element made before. */
    children?: JSX.Element;
    /** Whether it moves. Text that moves for more than five seconds needs a control that stops it. */
    playing?: boolean;
    /** Stops it while the pointer or the focus is in it, and while a finger is held on it. */
    pauseOnHover?: boolean;
    /** Moves it the other way. */
    reverse?: boolean;
    /** The axis it moves on. A vertical one needs a height. */
    orientation?: "horizontal" | "vertical";
    /** The fewest times the children are drawn, 4 unless given. More are drawn where they do not fill the width. */
    repeat?: number;
    /** Milliseconds from one round to the next, 100000 unless given. */
    duration?: number;
    /** The space between the children: a key of the `spacing` scale, a number of pixels or any CSS length. */
    gap?: VariableProp<typeof marqueeVariables, "marquee-gap">;
    /** Fades the children at both edges. */
    fadeEdges?: boolean;
    /** The colour the edges fade to, that of what is behind it. The page's background unless given. */
    fadeEdgeColor?: VariableProp<typeof marqueeVariables, "marquee-fade-color">;
    /** The length of each fade, a number of pixels or any CSS length. */
    fadeEdgeSize?: VariableProp<typeof marqueeVariables, "marquee-fade-size">;
  },
  never,
  MarqueeContext
>;

const defaults = defaultsOf<MarqueeProps>(marqueeVariables)({
  fadeEdges: true,
  orientation: "horizontal",
  playing: true,
});

const rootVariables = rootVariablesOf(marqueeVariables, defaults, {
  variables: {
    "marquee-duration": ({ duration }) => (duration === undefined ? undefined : `${duration}ms`),
    "marquee-fade-color": "fadeEdgeColor",
    "marquee-fade-size": "fadeEdgeSize",
    "marquee-gap": "gap",
    "marquee-repeat": (_props, _theme, { copiesCount }) => copiesCount,
  },
});

export function Marquee(rawProps: MarqueeProps) {
  const props = withDefaults(defaults, rawProps);
  let marquee: HTMLElement | undefined;
  const { contentRef, count } = createCopies({
    isVertical: () => props.orientation === "vertical",
    repeat: () => props.repeat,
    root: () => marquee,
  });
  const { root, part } = createParts(marqueeVariables, styles, props, {
    context: () => ({ copiesCount: count() }),
    keep: [
      "children",
      "duration",
      "fadeEdges",
      "orientation",
      "pauseOnHover",
      "playing",
      "repeat",
      "reverse",
    ],
    ...rootVariables,
    mod: () => ({
      fadeEdges: props.fadeEdges,
      orientation: props.orientation,
      pauseOnHover: props.pauseOnHover,
      paused: !props.playing,
      reverse: props.reverse,
    }),
  });
  return (
    <div {...root} ref={(element: HTMLDivElement) => (marquee = element)}>
      <div {...part("content")} ref={contentRef}>
        <Repeat count={count()}>
          {(copy) => (
            <div {...part("group")} aria-hidden={copy > 0 ? "true" : undefined}>
              {props.children}
            </div>
          )}
        </Repeat>
      </div>
    </div>
  );
}

Marquee.classes = {
  root: stableClass("Marquee", "root"),
  content: stableClass("Marquee", "content"),
  group: stableClass("Marquee", "group"),
};
Marquee.varsResolver = varsResolverOf(marqueeVariables, defaults, rootVariables);
Marquee.extend = extend<MarqueeProps>;
Marquee.withProps = withProps(Marquee);
