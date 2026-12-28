import { createElementValue } from "#/src/internal-browser-value.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { observe } from "#/src/internal-dom-observer.ts";
import {
  fullscreenElementOf,
  fullscreenEvents,
  toggleFullscreen,
} from "#/src/internal-fullscreen.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { isDocument, isShadowRoot } from "#/src/internal-node.ts";
import type { BrowserValue, RefSetter } from "#/src/types.ts";

export type FullscreenElementReturn<E extends Element> = {
  ref: RefSetter<E>;
  /** Shows the element fullscreen, or leaves fullscreen when anything is in it. */
  toggle: () => Promise<void>;
  /** Whether the element is what the page shows fullscreen. */
  fullscreen: BrowserValue<boolean>;
};

function isFullscreen(element: Element): boolean {
  const root = element.getRootNode();
  return (isDocument(root) || isShadowRoot(root)) && fullscreenElementOf(root) === element;
}

/**
 * Shows the element its ref is on fullscreen, and tells whether it is.
 *
 * `fullscreen` is read when the ref receives the element, and again each time anything on its page
 * enters or leaves fullscreen, by `toggle`, by the Escape key or by other code, and when the
 * element's size changes, as it does when the element leaves the page. So it turns `false`
 * when another element goes fullscreen over this one, and when the element leaves the page. It is
 * `false` on the server.
 *
 * `toggle` leaves fullscreen when anything on the page is in it, this element or not. It rejects
 * with the browser's error when it refuses, as it does outside an event handler, for an element
 * that is not on the page, and while the ref has no element and nothing is fullscreen. It does
 * nothing where the browser has no way to show the element fullscreen, during the server render,
 * and once the owner is disposed. Safari on iPhone may show only a `<video>` fullscreen, and does
 * not report it.
 *
 * ```tsx
 * const { ref, toggle, fullscreen } = createFullscreenElement();
 * return <figure ref={ref}><button onClick={toggle}>{fullscreen() ? "Close" : "Enlarge"}</button></figure>;
 * ```
 */
export function createFullscreenElement<E extends Element = Element>(): FullscreenElementReturn<E> {
  const current: { element: E | undefined } = { element: undefined };
  const [ref, fullscreen] = createElementValue<E, boolean>(
    false,
    isFullscreen,
    (element, deliver) => {
      current.element = element;
      const read = () => deliver(isFullscreen(element));
      return disposeAll([
        watchEvents(element.ownerDocument, fullscreenEvents, read),
        observe("ResizeObserver", element, undefined, read),
        () => {
          current.element = undefined;
        },
      ]);
    },
  );
  const toggle = createBrowserCommand(
    () => toggleFullscreen(current.element?.ownerDocument ?? document, current.element),
    () => Promise.resolve(),
  );
  return { ref, toggle, fullscreen };
}
