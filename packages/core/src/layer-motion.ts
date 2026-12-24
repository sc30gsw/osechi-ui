import type { JSX } from "@solidjs/web";
import { declarable } from "#/src/css-syntax.ts";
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

export function layerMotion(
  layer: string,
  transition: unknown,
  timing: LayerMotionTiming,
): JSX.CSSProperties {
  const styles = transitionOf(transition);
  const shown: JSX.CSSProperties = { ...styles?.common, ...styles?.in };
  const hidden: JSX.CSSProperties = { ...styles?.common, ...styles?.out };
  return written({
    [`--${layer}-transition-property`]: styles?.transitionProperty,
    [`--${layer}-in-opacity`]: shown.opacity,
    [`--${layer}-out-opacity`]: hidden.opacity,
    [`--${layer}-in-transform`]: shown.transform,
    [`--${layer}-out-transform`]: hidden.transform,
    [`--${layer}-in-transform-origin`]: shown["transform-origin"],
    [`--${layer}-out-transform-origin`]: hidden["transform-origin"],
    [`--${layer}-enter-duration`]: milliseconds(timing.enter),
    [`--${layer}-exit-duration`]: milliseconds(timing.exit),
    [`--${layer}-enter-delay`]: milliseconds(timing.enterDelay),
    [`--${layer}-exit-delay`]: milliseconds(timing.exitDelay),
    [`--${layer}-timing-function`]: timing.timingFunction,
  });
}
