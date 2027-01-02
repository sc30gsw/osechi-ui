import { createMutationObserverTarget } from "@osechi/primitives";
import { type Accessor, createEffect, createMemo, createSignal } from "solid-js";

/** @public */
export type TourTarget = string | HTMLElement | null | undefined;

export function elementOf(target: TourTarget): HTMLElement | undefined {
  if (!target) return undefined;
  if (typeof target !== "string") return target.isConnected ? target : undefined;
  try {
    return document.querySelector<HTMLElement>(target) ?? undefined;
  } catch {
    return undefined;
  }
}

export function createTargetElement(
  target: Accessor<TourTarget>,
): Accessor<HTMLElement | undefined> {
  const [changes, setChanges] = createSignal(0);
  const changed = () => setChanges((count) => count + 1);
  const element = createMemo(
    () => {
      changes();
      return elementOf(target());
    },
    { ssrSource: "client", loadingValue: undefined },
  );
  createEffect(target, () => queueMicrotask(changed));
  createMutationObserverTarget(changed, { childList: true, subtree: true }, () =>
    target() ? document.documentElement : undefined,
  );
  return element;
}

type Box = Readonly<Record<"top" | "right" | "bottom" | "left", number>>;

const liesIn = (inner: Box, outer: Box) =>
  inner.top >= outer.top &&
  inner.left >= outer.left &&
  inner.bottom <= outer.bottom &&
  inner.right <= outer.right;

function shownPartOf(element: Element): Box {
  const { top, left } = element.getBoundingClientRect();
  const innerTop = top + element.clientTop;
  const innerLeft = left + element.clientLeft;
  return {
    top: innerTop,
    left: innerLeft,
    bottom: innerTop + element.clientHeight,
    right: innerLeft + element.clientWidth,
  };
}

function clipsItsContent(element: Element): boolean {
  const { overflowX, overflowY } = getComputedStyle(element);
  return [overflowX, overflowY].some((overflow) => /auto|scroll|hidden/.test(overflow));
}

export function isAllInView(element: HTMLElement): boolean {
  const box = element.getBoundingClientRect();
  if (box.width === 0 && box.height === 0) return false;
  const page = { top: 0, left: 0, bottom: window.innerHeight, right: window.innerWidth };
  if (!liesIn(box, page)) return false;
  for (
    let around = element.parentElement;
    around !== null && around !== document.body;
    around = around.parentElement
  ) {
    if (clipsItsContent(around) && !liesIn(box, shownPartOf(around))) return false;
  }
  return true;
}
