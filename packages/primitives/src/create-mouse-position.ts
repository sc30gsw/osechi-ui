import { createBrowserValue, mapBrowserValue } from "#/src/internal-browser-value.ts";
import { watchEvents } from "#/src/internal-listener.ts";
import type { BrowserValue } from "#/src/types.ts";

/** Where the mouse is in the viewport, in CSS pixels from its left and top edges. */
export type MousePosition = { x: BrowserValue<number>; y: BrowserValue<number> };

/**
 * Where the mouse is in the viewport, followed over the whole page. Both are `0` until the mouse
 * first moves, since a page cannot ask where it is, and on the server. For the position in one
 * element use `createMouse`.
 *
 * ```tsx
 * const mouse = createMousePosition();
 * return <p>{mouse.x()}, {mouse.y()}</p>;
 * ```
 */
export function createMousePosition(): MousePosition {
  const position = createBrowserValue<{ x: number; y: number }>(
    (deliver, keep) =>
      keep(
        watchEvents(document, ["mousemove"], (event) =>
          deliver({ x: event.clientX, y: event.clientY }),
        ),
      ),
    { loadingValue: { x: 0, y: 0 } },
  );
  return {
    x: mapBrowserValue(position, ({ x }) => x),
    y: mapBrowserValue(position, ({ y }) => y),
  };
}
