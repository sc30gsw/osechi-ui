import { access, optionIfLoaded } from "#/src/internal-access.ts";
import { createElementAttachment } from "#/src/internal-attachment.ts";
import { createHeldRepeat } from "#/src/internal-hold-repeat.ts";
import { isNode } from "#/src/internal-node.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import type { HoldRepeatOptions, MaybeAccessor, RefSetter } from "#/src/types.ts";

/** `pointer` covers `mouse`, `touch` and a pen. */
export type HoldRepeatEvent = "pointer" | "mouse" | "touch" | "keyboard";

export type HoldRepeatHandlersOptions = HoldRepeatOptions & {
  /** Default `["pointer"]`. A change ends a hold without `onStop`. */
  events?: MaybeAccessor<readonly HoldRepeatEvent[] | undefined>;
  /**
   * The keys that hold the element with `keyboard`, such as `["ArrowUp"]`. Without it, any key but
   * Tab does. No key does while it is loading.
   */
  keys?: MaybeAccessor<readonly string[] | undefined>;
  /**
   * Whether the event that starts a hold loses its default action, such as the scroll of an arrow
   * key. Default `true`. A `touchstart` always keeps its own, so set the CSS `touch-action` of the
   * element to keep a finger from scrolling the page.
   */
  preventDefault?: MaybeAccessor<boolean | undefined>;
};

export type HoldRepeatHandlersReturn<E extends Element> = {
  /** Goes on the element that the user holds. */
  readonly ref: RefSetter<E>;
  readonly start: () => void;
  readonly stop: () => void;
};

const pointerAlone: readonly HoldRepeatEvent[] = Object.freeze(["pointer"] as const);
const emulatedMouseWithin = 500;

function heardOf(events: readonly HoldRepeatEvent[]): readonly HoldRepeatEvent[] {
  return events.includes("pointer")
    ? events.filter((event) => event !== "mouse" && event !== "touch")
    : events;
}

function holdsWith(keys: readonly string[] | undefined, key: string): boolean {
  return keys ? keys.includes(key) : key !== "Tab";
}

function physicalKey(event: KeyboardEvent): string {
  return event.code || event.key;
}

function isDisabled(element: Element): boolean {
  return element.matches(":disabled");
}

/**
 * Runs `onTrigger` as `createHoldRepeat` does while the user holds the element its ref is on. Any
 * mouse button starts a hold, and a disabled button holds nothing. The hold also ends when
 * the mouse leaves the element, though a finger can slide off it, and with `keyboard` when focus
 * leaves.
 *
 * A press with a screen reader is a click, which holds nothing, and `pointer` hears no key. For a
 * button, list `keyboard` too, or give the user another way to the same value, such as a field.
 *
 * When the element leaves the page, or the owner is disposed, the hold ends and nothing more is
 * called. Nothing is added on the server.
 *
 * ```tsx
 * const { ref } = createHoldRepeatHandlers(() => setCount((count) => count + 1), {
 *   delay: 400,
 *   interval: 100,
 *   events: ["pointer", "keyboard"],
 *   keys: ["Enter", " "],
 * });
 * return <button ref={ref}>More</button>;
 * ```
 */
export function createHoldRepeatHandlers<E extends Element = Element>(
  onTrigger: () => void,
  options?: HoldRepeatHandlersOptions,
): HoldRepeatHandlersReturn<E> {
  const held: { element?: Element } = {};
  const { start, stop, drop } = createHeldRepeat(() => {
    if (held.element && isDisabled(held.element)) stop();
    else onTrigger();
  }, options);
  const prevent = (event: Event) => {
    if (optionIfLoaded(() => options?.preventDefault) ?? true) event.preventDefault();
  };
  const touch = { lastAt: Number.NEGATIVE_INFINITY };
  const ref = createElementAttachment<E, readonly HoldRepeatEvent[]>(
    (element: Element, events) => {
      const isKeyOfHold = ({ key }: KeyboardEvent) =>
        optionIfLoaded(() => holdsWith(access(options?.keys), key)) ?? false;
      const down: { key: string | undefined } = { key: undefined };
      const release = () => {
        down.key = undefined;
        stop();
      };
      const press = (key?: string) => {
        if (isDisabled(element)) return;
        down.key = key;
        held.element = element;
        start();
      };
      const startBy = (event: Event) => {
        if (!isDisabled(element)) prevent(event);
        press();
      };
      const touched = (then: () => void) => () => {
        touch.lastAt = Date.now();
        then();
      };
      const watch: Readonly<Record<HoldRepeatEvent, () => () => void>> = {
        pointer: () =>
          disposeAll([
            watchEvents(element, ["pointerdown"], startBy),
            watchEvents(element, ["pointerup", "pointerleave", "pointercancel"], stop),
          ]),
        mouse: () =>
          disposeAll([
            watchEvents(element, ["mousedown"], (event) => {
              if (Date.now() - touch.lastAt >= emulatedMouseWithin) startBy(event);
            }),
            watchEvents(element, ["mouseup", "mouseleave"], stop),
          ]),
        touch: () =>
          disposeAll([
            watchEvents(element, ["touchstart"], touched(press), { passive: true }),
            watchEvents(element, ["touchend", "touchcancel"], touched(stop)),
          ]),
        keyboard: () =>
          disposeAll([
            watchEvents(element, ["keydown"], (event) => {
              if (!isKeyOfHold(event)) return;
              prevent(event);
              if (!event.repeat) press(physicalKey(event));
            }),
            watchEvents(element, ["keyup"], (event) => {
              const ends = down.key
                ? event.key === "Meta" || physicalKey(event) === down.key
                : event.key !== "Meta" && isKeyOfHold(event);
              if (ends) release();
            }),
            watchEvents(element, ["focusout"], ({ relatedTarget }) => {
              if (!isNode(relatedTarget) || !element.contains(relatedTarget)) release();
            }),
          ]),
      };
      return disposeAll([...heardOf(events).map((event) => watch[event]()), drop]);
    },
    () => access(options?.events) ?? pointerAlone,
  );
  return {
    ref,
    start: () => {
      held.element = undefined;
      start();
    },
    stop,
  };
}
