import type { JSX } from "@solidjs/web";
import { untrack } from "solid-js";
import { isGiven } from "#/src/is-given.ts";
import { layerMotion } from "#/src/layer-motion.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { createTransitionTiming } from "#/src/transition-timing.ts";

type LayerTransition = {
  readonly transition: unknown;
  readonly duration: number;
  readonly exitDuration?: number;
  readonly enterDelay?: number;
  readonly exitDelay?: number;
  readonly timingFunction?: string;
};

const givenOf = (transition: object | undefined) =>
  Object.fromEntries(Object.entries(transition ?? {}).filter(([, value]) => isGiven(value)));

export function layerTransitionWith<Defaults extends object, Given extends object>(
  defaults: Defaults,
  ...given: readonly (Given | undefined)[]
): Given & Defaults {
  return Object.assign({}, defaults, ...given.map(givenOf)) as Given & Defaults;
}

export function whenSettled(
  shown: () => boolean,
  settled: (shown: boolean) => void,
): (shown: boolean) => void {
  return (nowShown) =>
    untrack(() => {
      if (nowShown === shown()) settled(nowShown);
    });
}

export function createLayerTiming(
  transition: () => LayerTransition,
): ReturnType<typeof createTransitionTiming> {
  return createTransitionTiming({
    get duration() {
      return transition().duration;
    },
    get exitDuration() {
      return transition().exitDuration;
    },
    get enterDelay() {
      return transition().enterDelay;
    },
    get exitDelay() {
      return transition().exitDelay;
    },
  });
}

export function createLayerMotion(
  transition: () => LayerTransition,
  timing = createLayerTiming(transition),
): () => JSX.CSSProperties {
  return () =>
    layerMotion(transition().transition, {
      enter: timing.durationOf(true),
      exit: timing.durationOf(false),
      enterDelay: timing.delayOf(true),
      exitDelay: timing.delayOf(false),
      timingFunction: transition().timingFunction ?? tokens["--osechi-ease-smooth"],
    });
}
