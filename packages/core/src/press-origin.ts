import { untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";

const origin = "--osechic-press-origin";

const percentAlong = (position: number, start: number, length: number) =>
  `${length === 0 ? 50 : ((position - start) / length) * 100}%`;

export const shrinksTowardsThePointer =
  (readGiven: () => unknown) =>
  (event: PointerEvent & { readonly currentTarget: HTMLElement }): void => {
    const pressed = event.currentTarget;
    const { left, top, width, height } = pressed.getBoundingClientRect();
    pressed.style.setProperty(
      origin,
      `${percentAlong(event.clientX, left, width)} ${percentAlong(event.clientY, top, height)}`,
    );
    callHandler(untrack(readGiven), event);
  };
