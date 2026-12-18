import { createResizeObserver } from "#/src/create-resize-observer.ts";
import { mapBrowserValue } from "#/src/internal-browser-value.ts";
import type { BrowserValue, MaybeAccessor, RefSetter } from "#/src/types.ts";

export type ElementSize<E extends Element> = {
  ref: RefSetter<E>;
  width: BrowserValue<number>;
  height: BrowserValue<number>;
};

/**
 * The width and height of the element's box, as `createResizeObserver` gives them: `0` wherever
 * it gives an empty box, and written at most once per animation frame. `options` is live, and its
 * `box`, the content box by default, names the box they measure.
 *
 * ```tsx
 * const size = createElementSize();
 * return <div ref={size.ref}>{size.height()}</div>;
 * ```
 */
export function createElementSize<E extends Element = Element>(
  options?: MaybeAccessor<ResizeObserverOptions | undefined>,
): ElementSize<E> {
  const [ref, rect] = createResizeObserver<E>(options);
  return {
    ref,
    width: mapBrowserValue(rect, ({ width }) => width),
    height: mapBrowserValue(rect, ({ height }) => height),
  };
}
