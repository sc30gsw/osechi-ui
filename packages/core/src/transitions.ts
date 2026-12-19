import type { JSX } from "@solidjs/web";
import { isRecord } from "#/src/box-mod.ts";

/** @public */
export type TransitionStyles = {
  readonly common?: JSX.CSSProperties;
  readonly in: JSX.CSSProperties;
  readonly out: JSX.CSSProperties;
  readonly transitionProperty: string;
};

function moved(shown: string, hidden: string, origin?: string): TransitionStyles {
  return {
    in: { opacity: "1", transform: shown },
    out: { opacity: "0", transform: hidden },
    ...(origin === undefined ? {} : { common: { "transform-origin": origin } }),
    transitionProperty: origin === undefined ? "opacity, transform" : "transform, opacity",
  };
}

function popped(origin: string, rise: string): TransitionStyles {
  return moved("scale(1)", `scale(.9) translateY(${rise})`, origin);
}

const transitions = {
  fade: { in: { opacity: "1" }, out: { opacity: "0" }, transitionProperty: "opacity" },
  "fade-up": moved("translateY(0)", "translateY(30px)"),
  "fade-down": moved("translateY(0)", "translateY(-30px)"),
  "fade-left": moved("translateX(0)", "translateX(30px)"),
  "fade-right": moved("translateX(0)", "translateX(-30px)"),
  scale: moved("scale(1)", "scale(0)", "top"),
  "scale-y": moved("scaleY(1)", "scaleY(0)", "top"),
  "scale-x": moved("scaleX(1)", "scaleX(0)", "left"),
  "skew-up": moved(
    "translateY(0) skew(0deg, 0deg)",
    "translateY(-20px) skew(-10deg, -5deg)",
    "top",
  ),
  "skew-down": moved(
    "translateY(0) skew(0deg, 0deg)",
    "translateY(20px) skew(-10deg, -5deg)",
    "bottom",
  ),
  "rotate-left": moved("translateY(0) rotate(0deg)", "translateY(20px) rotate(-5deg)", "bottom"),
  "rotate-right": moved("translateY(0) rotate(0deg)", "translateY(20px) rotate(5deg)", "top"),
  "slide-down": moved("translateY(0)", "translateY(-100%)", "top"),
  "slide-up": moved("translateY(0)", "translateY(100%)", "bottom"),
  "slide-left": moved("translateX(0)", "translateX(100%)", "left"),
  "slide-right": moved("translateX(0)", "translateX(-100%)", "right"),
  pop: popped("center center", "10px"),
  "pop-bottom-left": popped("bottom left", "10px"),
  "pop-bottom-right": popped("bottom right", "10px"),
  "pop-top-left": popped("top left", "-10px"),
  "pop-top-right": popped("top right", "-10px"),
} as const satisfies Record<string, TransitionStyles>;

/** @public */
export type TransitionName = keyof typeof transitions;

export type TransitionPhase =
  | "exited"
  | "pre-entering"
  | "entering"
  | "entered"
  | "pre-exiting"
  | "exiting";

const sideOf = {
  exited: "out",
  "pre-entering": "out",
  entering: "in",
  entered: "in",
  "pre-exiting": "out",
  exiting: "out",
} as const satisfies Record<TransitionPhase, keyof Pick<TransitionStyles, "in" | "out">>;

export function transitionOf(transition: unknown): TransitionStyles | undefined {
  if (typeof transition === "string") {
    return Object.hasOwn(transitions, transition)
      ? transitions[transition as TransitionName]
      : undefined;
  }
  return isTransitionStyles(transition) ? transition : undefined;
}

function isTransitionStyles(value: unknown): value is TransitionStyles {
  return (
    isRecord(value) &&
    isRecord(value.in) &&
    isRecord(value.out) &&
    typeof value.transitionProperty === "string" &&
    (value.common === undefined || isRecord(value.common))
  );
}

type Timing = { readonly duration: number; readonly timingFunction: string };

export function transitionStyles(
  transition: unknown,
  phase: TransitionPhase,
  { duration, timingFunction }: Timing,
): JSX.CSSProperties {
  const styles = transitionOf(transition);
  if (styles === undefined) return {};
  return {
    "-webkit-backface-visibility": "hidden",
    "transition-property": styles.transitionProperty,
    "transition-duration": `${duration}ms`,
    "transition-timing-function": timingFunction,
    ...styles.common,
    ...styles[sideOf[phase]],
  };
}
