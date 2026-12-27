import { access } from "#/src/internal-access.ts";
import type { LiveConfig } from "#/src/internal-equal.ts";
import {
  type Attach,
  createAttachment,
  createElementAttachmentWhen,
} from "#/src/internal-attachment.ts";
import { containsComposed, deepActiveElement } from "#/src/internal-active.ts";
import { lookUp } from "#/src/internal-browser-api.ts";
import {
  disposeAll,
  listenAsAsked,
  listenerSettings,
  watchEvents,
} from "#/src/internal-listener.ts";
import { isHtmlElement, isNode, viewOf } from "#/src/internal-node.ts";
import { type PressStarts, startedOutside, startsAfter } from "#/src/internal-press-decisions.ts";
import type { MaybeAccessor, RefSetter } from "#/src/types.ts";

/** Runs with the `pointerup` that completed a press outside, with a listed event outside, or with the window's `blur` when a frame outside took focus. */
export type ClickOutsideHandler<K extends keyof DocumentEventMap = "pointerup"> = (
  event: DocumentEventMap[K] | FocusEvent,
) => void;

type ListeningHow = { events: readonly string[] | null; capture: boolean };

type Listening = ListeningHow & { inside: readonly Element[] };

const press = { start: "pointerdown", end: "pointerup", cancel: "pointercancel" } as const;

function isPresent(node: Element | null | undefined): node is Element {
  return node !== null && node !== undefined;
}

function isOnPage(target: EventTarget | null): boolean {
  if (!isNode(target) || target.ownerDocument === null) return false;
  const body = lookUp(target.ownerDocument, "body");
  if (!body) return false;
  return target === target.ownerDocument.documentElement || body.contains(target);
}

function isOutside(event: Event, inside: readonly Element[]): boolean {
  if (!isOnPage(event.target)) return false;
  const path = event.composedPath();
  return inside.every((node) => !path.includes(node));
}

function pageOf(current: Listening): Document {
  return current.inside[0]?.ownerDocument ?? document;
}

function listenToEvents(
  current: Listening,
  events: readonly string[],
  handler: (event: Event) => void,
): () => void {
  return disposeAll(
    [...new Set(events)].map((type) =>
      listenAsAsked(pageOf(current), listenerSettings(type, current.capture), (event) => {
        if (isOutside(event, current.inside)) handler(event);
      }),
    ),
  );
}

function listenToPresses(current: Listening, handler: (event: Event) => void): () => void {
  const page = pageOf(current);
  let starts: PressStarts<EventTarget | null> = new Map();
  const endingOutside = new WeakSet<Event>();
  return disposeAll([
    watchEvents(page, [press.start], (event) => {
      starts = startsAfter(starts, {
        type: "down",
        pointer: event.pointerId,
        start: { target: event.target, outside: isOutside(event, current.inside) },
      });
    }),
    ...current.inside.map((node) =>
      watchEvents(node, [press.start], (event) => {
        starts = startsAfter(starts, { type: "downInside", pointer: event.pointerId });
      }),
    ),
    watchEvents(page, [press.end], (event) => {
      if (startedOutside(starts.get(event.pointerId), isOnPage)) endingOutside.add(event);
      starts = startsAfter(starts, { type: "end", pointer: event.pointerId });
    }),
    watchEvents(page, [press.cancel], (event) => {
      starts = startsAfter(starts, { type: "end", pointer: event.pointerId });
    }),
    listenAsAsked(page, listenerSettings(press.end, current.capture), (event) => {
      if (endingOutside.has(event) && isOutside(event, current.inside)) handler(event);
    }),
  ]);
}

function isFrame(node: Element | null): node is Element {
  return isHtmlElement(node) && node.localName === "iframe";
}

function listenToFrames(current: Listening, handler: (event: Event) => void): () => void {
  const page = pageOf(current);
  const look: { at: ReturnType<typeof setTimeout> | undefined } = { at: undefined };
  return disposeAll([
    watchEvents(viewOf(page) ?? window, ["blur"], (event) => {
      clearTimeout(look.at);
      look.at = setTimeout(() => {
        const active = deepActiveElement(page);
        if (!isFrame(active)) return;
        if (current.inside.every((node) => !containsComposed(node, active))) handler(event);
      }, 0);
    }),
    () => clearTimeout(look.at),
  ]);
}

/**
 * Calls `handler` when the user presses outside the element its ref is on, and returns that ref.
 * With `nodes`, inside is every node in the list instead, and the ref is not needed. A node that
 * is `null` or `undefined`, or a ref that has received no element, makes every press count as
 * inside.
 *
 * With `events` left out or `null`, a press is a `pointerdown` and the `pointerup` of the same
 * pointer, both outside, and the handler gets the `pointerup`. A press that starts inside and ends
 * outside, or the reverse, does nothing (WCAG 2.5.2), and a touch that scrolls ends in
 * `pointercancel` and does nothing. Each pointer is followed on its own. Where a press starts is
 * read in the document's capture phase, so a widget that stops its `pointerdown` cannot hide it.
 *
 * With a list of `events`, such as `["mousedown", "touchstart"]`, each listed event outside calls
 * the handler on its own, and the handler gets that event. Any event of `DocumentEventMap` can be
 * listed, so `["mousedown", "focusin"]` also closes a menu that the keyboard leaves. One that does
 * not bubble, such as `focus`, calls the handler only with `capture`, and one whose target is the
 * document itself, such as `visibilitychange`, never does.
 *
 * A press inside an `<iframe>` sends the page no event. The page's window loses focus to the frame
 * instead, so with every setting of `events` the handler also runs, in the next task, with the
 * window's `blur` when a frame outside holds focus after it. That is so for a frame that the
 * keyboard enters too. While focus is in a frame, a press in that one or in another sends no `blur`
 * and is not heard, and a frame in a closed shadow root is not found.
 *
 * Each region decides on its own, by containment alone: it neither reads nor prevents an event's
 * default. So a press outside two regions calls both handlers, and a press inside one and outside
 * the other calls only the other's. A component whose child layer is portaled outside its element
 * passes the layer's node through `nodes`, with its own, so a press inside the layer does not count
 * as outside the component.
 *
 * Inside is decided on an event's `composedPath()`, and for a frame on the tree around it, so
 * content in an open shadow root counts as inside its host. A closed shadow root hides its content
 * from that path, so there a listener on each inside node tells a press that starts inside, and the
 * rest of the press, or a listed event, is decided on the path the page sees. An event whose target
 * has left the page, removed by the same press, is never outside, and neither is any event while the
 * document has no body.
 *
 * `events`, `nodes`, `enabled` (default `true`) and `capture` (default `false`) are live, and the
 * lists are compared by value. `capture` puts the listener that ends a press, or the listed events'
 * listener, in the capture phase.
 *
 * ```tsx
 * const ref = createClickOutside(() => setOpened(false));
 * return <div ref={ref}>Menu</div>;
 * ```
 */
export function createClickOutside<K extends keyof DocumentEventMap = "pointerup">(
  handler: ClickOutsideHandler<K>,
  events?: MaybeAccessor<readonly K[] | null | undefined>,
  nodes?: MaybeAccessor<readonly (Element | null | undefined)[] | null | undefined>,
  enabled?: MaybeAccessor<boolean>,
  capture?: MaybeAccessor<boolean>,
): RefSetter<Element> {
  const call = (event: Event) => handler(event as DocumentEventMap[K]);
  const listen: Attach<[inside: readonly Element[], how: ListeningHow]> = (inside, how) =>
    disposeAll([
      how.events === null
        ? listenToPresses({ ...how, inside }, call)
        : listenToEvents({ ...how, inside }, how.events, call),
      listenToFrames({ ...how, inside }, call),
    ]);
  const how: LiveConfig<ListeningHow | undefined> = () =>
    access(enabled ?? true)
      ? { events: access(events) ?? null, capture: access(capture ?? false) }
      : undefined;
  createAttachment<Listening>(
    ({ inside, ...rest }) => listen(inside, rest),
    () => {
      const [listed, current] = [access(nodes), how()];
      return current && listed?.every(isPresent) ? { ...current, inside: listed } : undefined;
    },
  );
  return createElementAttachmentWhen<Element, ListeningHow>(
    (element, current) => listen([element], current),
    () => (access(nodes) ? undefined : how()),
  );
}
