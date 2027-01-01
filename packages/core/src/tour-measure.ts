import { type Accessor, createEffect, createMemo, createSignal } from "solid-js";
import { transitionsOf } from "#/src/after-transitions.ts";
import type { Rect, Size } from "#/src/floating-placement.ts";

type Measured = Readonly<Record<string, number | string | undefined>>;

function isSame(before: Measured | undefined, now: Measured): boolean {
  return before !== undefined && Object.keys(now).every((key) => before[key] === now[key]);
}

export function createMeasured<Now extends Measured>(
  measureOf: Accessor<(() => Now) | undefined>,
): Accessor<Now | undefined> {
  const [measured, setMeasured] = createSignal<Now | undefined>(undefined);
  const measuring = createMemo(measureOf);
  createEffect(measuring, (measure) => {
    if (measure === undefined) return;
    let last: Now | undefined;
    let frame = 0;
    const follow = () => {
      const now = measure();
      if (!isSame(last, now)) {
        last = now;
        setMeasured(() => now);
      }
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  });
  return () => (measuring() ? measured() : undefined);
}

function boxOf(element: Element): Rect {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
}

export function restingBoxOf(element: HTMLElement): () => Rect {
  let resting: Rect | undefined;
  let isPressed = false;
  return () => {
    const isDown = element.matches(":active");
    isPressed = isDown || (isPressed && transitionsOf(element).length > 0);
    if (!isPressed || resting === undefined) resting = boxOf(element);
    return resting;
  };
}

export const sizeOf = (element: HTMLElement): Size => ({
  width: element.offsetWidth,
  height: element.offsetHeight,
});
