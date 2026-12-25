import { optionIfLoaded } from "#/src/internal-access.ts";
import { createElementValue, mapBrowserValue } from "#/src/internal-browser-value.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import type { BrowserValue, MaybeAccessor, RefSetter } from "#/src/types.ts";

export type MouseOptions = {
  /** Whether `x` and `y` go back to `0` when the mouse leaves the element. Default `false`. */
  resetOnExit?: MaybeAccessor<boolean | undefined>;
};

export type MouseReturn<E extends Element> = {
  ref: RefSetter<E>;
  x: BrowserValue<number>;
  y: BrowserValue<number>;
};

const start = Object.freeze({ x: 0, y: 0 });

/**
 * Where the mouse is over the element its ref is on, and that ref: `x` and `y` in whole CSS pixels
 * from the element's left and top edges, never below `0`. They keep the last position when the
 * mouse leaves, unless `resetOnExit` is on, which is live. Both are `0` on the server, until the
 * mouse first moves over the element, and when the ref moves to another element or its element
 * goes away. For the position in the viewport, with no element, use `createMousePosition`.
 *
 * ```tsx
 * const { ref, x, y } = createMouse({ resetOnExit: true });
 * return <div ref={ref}>{x()}, {y()}</div>;
 * ```
 */
export function createMouse<E extends Element = Element>(options?: MouseOptions): MouseReturn<E> {
  const [ref, position] = createElementValue<E, { x: number; y: number }>(
    start,
    () => start,
    (element, deliver) =>
      disposeAll([
        watchEvents<Element, "mousemove">(element, ["mousemove"], (event) => {
          const { left, top } = element.getBoundingClientRect();
          deliver({
            x: Math.max(0, Math.round(event.clientX - left)),
            y: Math.max(0, Math.round(event.clientY - top)),
          });
        }),
        watchEvents<Element, "mouseleave">(element, ["mouseleave"], () => {
          if (optionIfLoaded(() => options?.resetOnExit)) deliver(start);
        }),
      ]),
  );
  return {
    ref,
    x: mapBrowserValue(position, ({ x }) => x),
    y: mapBrowserValue(position, ({ y }) => y),
  };
}
