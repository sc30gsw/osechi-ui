import { access } from "#/src/internal-access.ts";
import { createElementAttachment } from "#/src/internal-attachment.ts";
import {
  type EventOf,
  listenAsAsked,
  type ListenerSettings,
  listenerSettings,
} from "#/src/internal-listener.ts";
import type { ListenerOptions, MaybeAccessor, RefSetter } from "#/src/types.ts";

/**
 * Listens to `type` on the element its ref is on, an HTML, SVG or MathML element, and returns that
 * ref. Put the ref on one element: the listener moves to each element the ref receives, and is
 * removed when the owner is disposed. Nothing is added on the server, or before the ref receives
 * an element.
 *
 * The event is typed by the event map of `E`, an SVG or MathML element's own map or else an HTML
 * element's; a name the map does not hold gives an `Event`. `type` and `options` are live, as
 * `ListenerOptions` says.
 *
 * ```tsx
 * const ref = createEventListener("pointerenter", () => setHinted(true));
 * return <button ref={ref}>Save</button>;
 * ```
 */
export function createEventListener<K extends string, E extends Element = Element>(
  type: MaybeAccessor<K>,
  listener: (event: EventOf<E, K>) => void,
  options?: MaybeAccessor<ListenerOptions | undefined>,
): RefSetter<E> {
  return createElementAttachment<E, ListenerSettings<K>>(
    (element, settings) => listenAsAsked<E, K>(element, settings, listener),
    () => listenerSettings(access(type), access(options)),
  );
}
