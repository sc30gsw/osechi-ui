import { untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import type { CompiledPart } from "#/src/part-sources.ts";

const x = "--osechic-press-x";
const y = "--osechic-press-y";

const percentAlong = (position: number, start: number, length: number) =>
  `${length === 0 ? 50 : (((position - start) / length) * 100).toFixed(1)}%`;

export const shrinksWhilePressed = (part: CompiledPart | undefined): boolean =>
  typeof part?.[x] === "string";

export const shrinksTowardsThePointer =
  (readGiven: () => unknown) =>
  (event: PointerEvent & { readonly currentTarget: HTMLElement }): void => {
    const pressed = event.currentTarget;
    const { left, top, width, height } = pressed.getBoundingClientRect();
    pressed.style.setProperty(x, percentAlong(event.clientX, left, width));
    pressed.style.setProperty(y, percentAlong(event.clientY, top, height));
    callHandler(untrack(readGiven), event);
  };
