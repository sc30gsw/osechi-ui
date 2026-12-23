import { access } from "#/src/internal-access.ts";
import { createEachElementAttachment } from "#/src/internal-attachment.ts";
import {
  type EventOf,
  listenAsAsked,
  type ListenerSettings,
  listenerSettings,
} from "#/src/internal-listener.ts";
import type { ListenerOptions, MaybeAccessor, RefSetter } from "#/src/types.ts";

/**
 * Listens to `type` on each element its ref is on, an HTML, SVG or MathML element, and returns that
 * ref. One ref can be on several elements at once, such as every row of a `<For>`. An element keeps
 * the listener while any branch that gave it to the ref is there, and all of them lose it when the
 * owner is disposed. A ref called outside every branch, as in an event handler, an effect callback
 * or `onSettled`, moves the listener off the last element it got that way.
 * Nothing is added on the server, or before the ref receives an element.
 *
 * The listener is called with its element as `this`, unless it is an arrow function.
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
  listener: (this: E, event: EventOf<E, K>) => void,
  options?: MaybeAccessor<ListenerOptions | undefined>,
): RefSetter<E> {
  return createEachElementAttachment<E, ListenerSettings<K>>(
    (element, settings) =>
      listenAsAsked<E, K>(element, settings, (event) => listener.call(element, event)),
    () => listenerSettings(access(type), access(options)),
  );
}
