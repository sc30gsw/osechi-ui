import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, onCleanup, untrack } from "solid-js";
import { isGiven } from "#/src/is-given.ts";
import { layerMotion } from "#/src/layer-motion.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { createTransitionTiming } from "#/src/transition-timing.ts";

type LayerTiming = {
  readonly duration: number;
  readonly exitDuration?: number;
  readonly enterDelay?: number;
  readonly exitDelay?: number;
};

type LayerTransition = LayerTiming & {
  readonly transition: unknown;
  readonly timingFunction?: string;
};

const givenOf = (transition: object | undefined) =>
  Object.fromEntries(Object.entries(transition ?? {}).filter(([, value]) => isGiven(value)));

type LayerTransitionOf<Defaults, Given> = Given &
  Omit<Defaults, "exitDuration"> & { readonly exitDuration?: number };

export function layerTransitionWith<Defaults extends object, Given extends object>(
  defaults: Defaults,
  ...given: readonly (Given | undefined)[]
): LayerTransitionOf<Defaults, Given> {
  const named: Given = Object.assign({}, ...given.map(givenOf));
  const exitsWithDuration = "duration" in named ? { exitDuration: undefined } : {};
  return { ...defaults, ...exitsWithDuration, ...named } as LayerTransitionOf<Defaults, Given>;
}

export function createSettled(
  shown: () => boolean,
  settled: (shown: boolean) => void,
): (shown: boolean) => void {
  let isRemoved = false;
  onCleanup(() => {
    isRemoved = true;
  });
  const tell = (nowShown: boolean) =>
    untrack(() => {
      if (!isRemoved && nowShown === shown()) settled(nowShown);
    });
  return (nowShown) => (nowShown ? tell(true) : queueMicrotask(() => tell(false)));
}

export function createLayerTiming(
  transition: () => LayerTiming,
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

export function createOpenSinceMount(shown: () => boolean): () => boolean {
  return createMemo<boolean>((wasOpen = true) => wasOpen && shown());
}

export function createLayerMotion(
  transition: () => LayerTransition,
  openSinceMount: () => boolean,
  timing = createLayerTiming(transition),
): () => JSX.CSSProperties {
  return () =>
    layerMotion(
      transition().transition,
      {
        enter: timing.durationOf(true),
        exit: timing.durationOf(false),
        enterDelay: timing.delayOf(true),
        exitDelay: timing.delayOf(false),
        timingFunction: transition().timingFunction ?? tokens["--osechi-ease-smooth"],
      },
      openSinceMount(),
    );
}

const startOf = {
  opacity: "--layer-start-opacity",
  transform: "--layer-start-transform",
} as const;

function hasAnInverse(transform: string): boolean {
  try {
    return !Number.isNaN(new DOMMatrix(transform.replaceAll("%", "px")).inverse().a);
  } catch {
    return false;
  }
}

export function enterFromWhereItIs(
  shown: () => boolean,
  layer: () => HTMLElement | undefined,
): { readonly hasLeft: () => void } {
  let leaving: HTMLElement | undefined;
  createEffect(shown, (isShown, wasShown) => {
    const element = untrack(layer);
    if (!isShown) {
      for (const start of Object.values(startOf)) element?.style.removeProperty(start);
      if (wasShown) leaving = element;
      return;
    }
    if (element === undefined || element !== leaving) return;
    const now = getComputedStyle(element);
    element.style.setProperty(startOf.opacity, now.opacity);
    if (hasAnInverse(now.getPropertyValue("--layer-out-transform"))) {
      element.style.setProperty(startOf.transform, now.transform);
    }
  });
  return {
    hasLeft: () => {
      leaving = undefined;
    },
  };
}
