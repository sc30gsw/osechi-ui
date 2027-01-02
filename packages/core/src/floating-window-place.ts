import type { JSX } from "@solidjs/web";
import type { FloatingWindowSize } from "#/src/floating-window-size.ts";
import { isGiven } from "#/src/is-given.ts";

/** @public */
export type FloatingWindowPosition = {
  /** Pixels between the left edge of the viewport and that of the window. */
  readonly x: number;
  /** Pixels between the top edge of the viewport and that of the window. */
  readonly y: number;
};

/** @public */
export type FloatingWindowEdges = {
  /** Pixels from the top edge of the viewport. It wins over `bottom`. */
  readonly top?: number;
  /** Pixels from the left edge of the viewport. It wins over `right`. */
  readonly left?: number;
  /** Pixels from the right edge of the viewport. */
  readonly right?: number;
  /** Pixels from the bottom edge of the viewport. */
  readonly bottom?: number;
};

export function inPixels(length: number | undefined): string | undefined {
  return length === undefined ? undefined : `${length}px`;
}

export function styleOfEdges(edges: FloatingWindowEdges | undefined): JSX.CSSProperties {
  const { top, left, right, bottom } = edges ?? {};
  const winning = {
    ...(isGiven(left) ? { left } : { right }),
    ...(isGiven(top) ? { top } : { bottom }),
  };
  return Object.fromEntries(
    Object.entries(winning).flatMap(([edge, distance]) =>
      isGiven(distance) ? [[edge, inPixels(distance)]] : [],
    ),
  );
}

export function sizeOf(element: HTMLElement | undefined): FloatingWindowSize {
  const { width = 0, height = 0 } = element?.getBoundingClientRect() ?? {};
  return { width, height };
}

export function roomInTheViewport(element: HTMLElement, offset: number): FloatingWindowSize {
  const { left, top } = element.getBoundingClientRect();
  const { clientWidth, clientHeight } = element.ownerDocument.documentElement;
  return { width: clientWidth - left - offset, height: clientHeight - top - offset };
}
