import { createReducedMotion } from "@osechi/primitives";
import { createEnv } from "#/src/env.ts";

export const defaultDuration = 250;

export type TransitionTiming = {
  readonly duration?: number;
  readonly exitDuration?: number;
  readonly enterDelay?: number;
  readonly exitDelay?: number;
};

export function createTransitionTiming(timing: TransitionTiming) {
  const reducedMotion = createReducedMotion();
  const env = createEnv();
  return {
    durationOf: (entering: boolean): number => {
      if (reducedMotion() || env() === "test") return 0;
      const duration = timing.duration ?? defaultDuration;
      return entering ? duration : (timing.exitDuration ?? duration);
    },
    delayOf: (entering: boolean): number | undefined => {
      if (env() === "test") return undefined;
      return entering ? timing.enterDelay : timing.exitDelay;
    },
  };
}
