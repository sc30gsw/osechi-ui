import type { JSX } from "@solidjs/web";
import { declarable } from "#/src/css-syntax.ts";
import { type TransitionName, transitionOf } from "#/src/transitions.ts";

type Moved = {
  readonly opacity?: string;
  readonly transform?: string;
  readonly "transform-origin"?: string;
};

export type ModalTransitionStyles = {
  readonly in: Moved;
  readonly out: Moved;
  readonly common?: Moved;
  readonly transitionProperty: string;
};

export type ModalTransitionProps = {
  /** A named transition, `fade-down` unless given, or the styles of one: the `opacity`, `transform` and `transform-origin` of its `in` and `out` sides, those of both in `common`, and the properties it transitions. */
  transition?: TransitionName | ModalTransitionStyles;
  /** The enter transition's length in milliseconds, 200 unless given. */
  duration?: number;
  /** The exit transition's length in milliseconds; `duration` unless given. */
  exitDuration?: number;
  /** `--osechi-ease-smooth` unless given. */
  timingFunction?: string;
  /** Milliseconds to wait before the enter transition starts. */
  enterDelay?: number;
  /** Milliseconds to wait before the exit transition starts. */
  exitDelay?: number;
  /** Called once the enter transition has run, after `onEnterTransitionEnd`. */
  onEntered?: () => void;
  /** Called once the exit transition has run, after `onExitTransitionEnd`. */
  onExited?: () => void;
};

export type ModalPartTransitionProps = Omit<ModalTransitionProps, "onEntered" | "onExited">;

export type ModalMotionTiming = {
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

export function modalMotion(transition: unknown, timing: ModalMotionTiming): JSX.CSSProperties {
  const styles = transitionOf(transition);
  const shown: JSX.CSSProperties = { ...styles?.common, ...styles?.in };
  const hidden: JSX.CSSProperties = { ...styles?.common, ...styles?.out };
  return written({
    "--modal-transition-property": styles?.transitionProperty,
    "--modal-in-opacity": shown.opacity,
    "--modal-out-opacity": hidden.opacity,
    "--modal-in-transform": shown.transform,
    "--modal-out-transform": hidden.transform,
    "--modal-in-transform-origin": shown["transform-origin"],
    "--modal-out-transform-origin": hidden["transform-origin"],
    "--modal-enter-duration": milliseconds(timing.enter),
    "--modal-exit-duration": milliseconds(timing.exit),
    "--modal-enter-delay": milliseconds(timing.enterDelay),
    "--modal-exit-delay": milliseconds(timing.exitDelay),
    "--modal-timing-function": timing.timingFunction,
  });
}
