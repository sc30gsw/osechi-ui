import { createMediaQuery } from "@osechi/primitives";
import { createEnv } from "#/src/env.ts";

export const defaultDuration = 250;

export type TransitionTiming = {
  readonly duration: number;
  readonly exitDuration?: number;
  readonly enterDelay?: number;
  readonly exitDelay?: number;
};

export function createTransitionTiming(timing: TransitionTiming) {
  const reducedMotion = createMediaQuery("(prefers-reduced-motion: reduce)");
  const env = createEnv();
  return {
    durationOf: (entering: boolean): number => {
      if (reducedMotion() || env() === "test") return 0;
      return entering ? timing.duration : (timing.exitDuration ?? timing.duration);
    },
    delayOf: (entering: boolean): number | undefined => {
      if (env() === "test") return undefined;
      return entering ? timing.enterDelay : timing.exitDelay;
    },
  };
}
