import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Show, untrack } from "solid-js";
import { createFloatingIndicator } from "#/src/create-floating-indicator.ts";
import { createEnv } from "#/src/env.ts";
import { floatingIndicatorVariables } from "#/src/FloatingIndicator.variables.ts";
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
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--transition-duration": "150ms",
    boxSizing: "border-box",
    left: 0,
    pointerEvents: "none",
    position: "absolute",
    top: 0,
    transitionDuration: "var(--transition-duration)",
    transitionProperty: {
      default: "transform, width, height",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    zIndex: 0,
  },
});

type FloatingIndicatorContext = {
  /** Whether the user asked for less motion. The indicator then jumps. */
  readonly shouldReduceMotion: boolean;
};

export type FloatingIndicatorProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The element that the indicator lies over, at its size. Another one is slid to, and with none nothing renders. It is followed as it or the parent is resized. */
    target: HTMLElement | null | undefined;
    /** The element around the target and the indicator, which needs `position: relative`. With none nothing renders. */
    parent: HTMLElement | null | undefined;
    /** How long a slide takes, 150 ms unless given: a number of milliseconds or any CSS time. Under `prefers-reduced-motion: reduce` the indicator jumps. */
    transitionDuration?: number | string;
    /** Hides the indicator until a transition of the parent, or of an element around it, has ended, for a parent that comes in with one. With no such transition it stays hidden. Under `prefers-reduced-motion: reduce` it hides nothing. */
    displayAfterTransitionEnd?: boolean;
    /** Called when the indicator starts to slide to a new place. */
    onTransitionStart?: () => void;
    /** Called once the slide has ended. A slide that another one interrupts, or whose target goes away, reports no end. */
    onTransitionEnd?: () => void;
    children?: JSX.Element;
  },
  never,
  FloatingIndicatorContext
>;

const defaults = defaultsOf<FloatingIndicatorProps>(floatingIndicatorVariables)({});

const rootVariables = rootVariablesOf(floatingIndicatorVariables, defaults, {
  variables: {
    "transition-duration": ({ transitionDuration }) =>
      typeof transitionDuration === "number"
        ? `${transitionDuration}ms`
        : transitionDuration || undefined,
  },
});

export function FloatingIndicator(rawProps: FloatingIndicatorProps) {
  const props = withDefaults(defaults, rawProps);
  const env = createEnv();
  const indicator = createFloatingIndicator({
    target: () => props.target,
    parent: () => props.parent,
    waitsForParent: () => props.displayAfterTransitionEnd === true,
    onCall: (call) =>
      untrack(() => (call === "start" ? props.onTransitionStart : props.onTransitionEnd))?.(),
  });
  const { root } = createParts(floatingIndicatorVariables, styles, props, {
    context: () => ({
      get shouldReduceMotion() {
        return indicator.reducedMotion();
      },
    }),
    variables: {
      "transition-duration": (given) =>
        env() === "test" ? "0ms" : rootVariables.variables["transition-duration"](given),
    },
    keep: [
      "target",
      "parent",
      "transitionDuration",
      "displayAfterTransitionEnd",
      "onTransitionStart",
      "onTransitionEnd",
      "children",
    ],
    mod: () => ({ initialized: indicator.isPlaced(), hidden: indicator.hidden() }),
    fallback: { "aria-hidden": () => "true" },
    hiddenByStyle: indicator.hidden,
    winningStyle: indicator.style,
  });
  return (
    <Show when={indicator.followed()}>
      <div {...root} ref={[indicator.ref, untrack(() => root.ref) ?? []]}>
        {props.children}
      </div>
    </Show>
  );
}

FloatingIndicator.classes = { root: stableClass("FloatingIndicator", "root") };
FloatingIndicator.varsResolver = varsResolverOf(
  floatingIndicatorVariables,
  defaults,
  rootVariables,
);
FloatingIndicator.extend = extend<FloatingIndicatorProps>;
FloatingIndicator.withProps = withProps(FloatingIndicator);
