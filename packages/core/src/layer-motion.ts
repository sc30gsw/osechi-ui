import type { JSX } from "@solidjs/web";
import { declarable } from "#/src/css-syntax.ts";
import type { FloatingSide } from "#/src/floating-position.ts";
import { transitionOf } from "#/src/transitions.ts";

type Moved = {
  readonly opacity?: string;
  readonly transform?: string;
  readonly "transform-origin"?: string;
};

export type LayerTransitionStyles = {
  readonly in: Moved;
  readonly out: Moved;
  readonly common?: Moved;
  readonly transitionProperty: string;
};

const enterFrom = Symbol("enterFrom");

type DefaultLayerTransition = LayerTransitionStyles & { readonly [enterFrom]: string };

const shrinksAsItLeaves = {
  in: { opacity: "1", transform: "none" },
  out: { opacity: "0", transform: "scale(0.95)" },
  transitionProperty: "opacity, transform",
} as const satisfies LayerTransitionStyles;

export const settlesInPlace: DefaultLayerTransition = {
  ...shrinksAsItLeaves,
  [enterFrom]: "scale(1.05)",
};

export const risesOntoTheStack = {
  in: { opacity: "1", transform: "none" },
  out: { opacity: "0", transform: "translateY(50px)" },
  transitionProperty: "opacity, transform",
} as const satisfies LayerTransitionStyles;

const towardsTheTarget = {
  top: "translateY(4px)",
  right: "translateX(-4px)",
  bottom: "translateY(-4px)",
  left: "translateX(4px)",
} as const satisfies Record<FloatingSide, string>;

export function growsFromTheTarget(side: FloatingSide): DefaultLayerTransition {
  return {
    ...shrinksAsItLeaves,
    [enterFrom]: `${towardsTheTarget[side]} scale(0.9)`,
    common: { "transform-origin": "var(--transform-origin, center)" },
  };
}

export type LayerMotionTiming = {
  readonly enter: number;
  readonly exit: number;
  readonly enterDelay: number | undefined;
  readonly exitDelay: number | undefined;
  readonly timingFunction: string;
};

const milliseconds = (value: number | undefined) =>
  value === undefined || !Number.isFinite(value) ? undefined : `${value}ms`;

function written(declarations: Readonly<Record<`--${string}`, unknown>>): JSX.CSSProperties {
  return Object.fromEntries(
    Object.entries(declarations).map(([property, value]) => {
      const kept = declarable(value);
      return [
        property,
        typeof kept === "string" || typeof kept === "number" ? String(kept) : "initial",
      ];
    }),
  );
}

const isDefault = (styles: object | undefined): styles is DefaultLayerTransition =>
  styles !== undefined && enterFrom in styles;

export function layerMotion(
  transition: unknown,
  timing: LayerMotionTiming,
  openSinceMount: boolean,
): JSX.CSSProperties {
  const styles = transitionOf(transition);
  const shown: JSX.CSSProperties = { ...styles?.common, ...styles?.in };
  const hidden: JSX.CSSProperties = { ...styles?.common, ...styles?.out };
  const entersAtOnce = timing.enter === 0 && timing.enterDelay === undefined;
  const start = isDefault(styles) ? styles[enterFrom] : hidden.transform;
  const from = openSinceMount || entersAtOnce ? shown : { ...hidden, transform: start };
  return written({
    "--layer-transition-property": styles?.transitionProperty,
    "--layer-in-opacity": shown.opacity,
    "--layer-from-opacity": from.opacity,
    "--layer-out-opacity": hidden.opacity,
    "--layer-in-transform": shown.transform,
    "--layer-from-transform": from.transform,
    "--layer-from-transform-origin": from["transform-origin"],
    "--layer-out-transform": hidden.transform,
    "--layer-in-transform-origin": shown["transform-origin"],
    "--layer-out-transform-origin": hidden["transform-origin"],
    "--layer-enter-duration": milliseconds(timing.enter),
    "--layer-exit-duration": milliseconds(timing.exit),
    "--layer-enter-delay": milliseconds(timing.enterDelay),
    "--layer-exit-delay": milliseconds(timing.exitDelay),
    "--layer-timing-function": timing.timingFunction,
  });
}
