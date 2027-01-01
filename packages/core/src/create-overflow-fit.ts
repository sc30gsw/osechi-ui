import { createEffect, createSignal, flush, untrack } from "solid-js";
import {
  type FitRules,
  type FitSizes,
  fittingCount,
  sameSizes,
  sameWidth,
} from "#/src/overflow-list-fit.ts";
import { readSizes } from "#/src/overflow-list-sizes.ts";

export function createOverflowFit(props: {
  readonly changes: () => readonly unknown[];
  readonly list: () => HTMLElement | undefined;
  readonly fewest: () => number;
  readonly most: () => number;
  readonly rules: () => FitRules;
}) {
  let overflow: HTMLElement | undefined;
  const standing = () => (overflow?.isConnected ? overflow : undefined);
  const [fitting, setFitting] = createSignal(Number.POSITIVE_INFINITY);
  const [measuring, setMeasuring] = createSignal(false);
  const [settled, setSettled] = createSignal(Number.POSITIVE_INFINITY);
  const shown = () => Math.min(fitting(), props.most());
  const restWidths = new Map<number, number | undefined>();
  const fit = (element: HTMLElement) => {
    setMeasuring(true);
    flush();
    const { available, gap, items, overflow: before } = readSizes(element, standing());
    const countWith = (overflowWidth: number | undefined) =>
      untrack(() =>
        Math.max(
          props.fewest(),
          fittingCount({ available, gap, items, overflow: overflowWidth }, props.rules()),
        ),
      );
    const remembered = (count: number): number | undefined => {
      if (!restWidths.has(count)) return undefined;
      const next = countWith(restWidths.get(count));
      return next < count ? remembered(next) : count;
    };
    const settle = (count: number): void => {
      setFitting(count);
      flush();
      const { overflow: rest } = readSizes(element, standing());
      restWidths.set(count, rest);
      const next = countWith(rest);
      if (next < count) settle(next);
    };
    const now = untrack(shown);
    if (!sameWidth(restWidths.get(now), before)) restWidths.clear();
    const widest = countWith(undefined);
    const noOtherFits = before !== undefined && countWith(before) === now && countWith(0) <= now;
    setMeasuring(false);
    if (!noOtherFits && remembered(widest) !== now) settle(widest);
    setSettled(untrack(shown));
    flush();
  };
  createEffect(props.changes, () => {
    const element = untrack(props.list);
    restWidths.clear();
    if (element === undefined || typeof ResizeObserver === "undefined") return undefined;
    let fitted: FitSizes | undefined;
    let nextFrame: number | undefined;
    let left = false;
    const fitAgain = () => {
      fit(element);
      fitted = readSizes(element, standing());
    };
    const sizes = new ResizeObserver(() => {
      if (fitted !== undefined && sameSizes(fitted, readSizes(element, standing()))) return;
      sizes.disconnect();
      fitAgain();
      nextFrame = requestAnimationFrame(watch);
    });
    const watch = () => {
      nextFrame = undefined;
      for (const each of [element, ...element.children, ...(standing()?.children ?? [])]) {
        sizes.observe(each);
      }
    };
    const added = new MutationObserver((changes) => {
      if (nextFrame !== undefined) return;
      if (changes.some(({ target }) => target === element || target === overflow)) watch();
    });
    added.observe(element, { childList: true, subtree: true });
    queueMicrotask(() => {
      if (left) return;
      fitAgain();
      watch();
    });
    return () => {
      left = true;
      if (nextFrame !== undefined) cancelAnimationFrame(nextFrame);
      added.disconnect();
      sizes.disconnect();
    };
  });
  return {
    measuring,
    overflowRef: (element: HTMLElement) => (overflow = element),
    settled: () => Math.min(settled(), props.most()),
    shown,
  };
}
