import { access, optionIfLoaded } from "#/src/internal-access.ts";
import { createElementAttachment } from "#/src/internal-attachment.ts";
import { createHeldRepeat } from "#/src/internal-hold-repeat.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import type { HoldRepeatOptions, MaybeAccessor, RefSetter } from "#/src/types.ts";

/** An input that can hold an element. `pointer` covers the mouse, a finger and a pen. */
export type HoldRepeatEvent = "pointer" | "mouse" | "touch" | "keyboard";

export type HoldRepeatHandlersOptions = HoldRepeatOptions & {
  /**
   * The inputs that hold the element. Default `["pointer"]`. With `pointer`, leave out `mouse` and
   * `touch`, or each press starts twice. A change ends a hold without `onStop`.
   */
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
  /** Starts a hold from code. */
  readonly start: () => void;
  /** Stops the hold from code. */
  readonly stop: () => void;
};

const pointerAlone: readonly HoldRepeatEvent[] = Object.freeze(["pointer"] as const);
const emulatedMouseWithin = 500;

function holdsWith(keys: readonly string[] | undefined, key: string): boolean {
  return keys ? keys.includes(key) : key !== "Tab";
}

/**
 * Runs `onTrigger` while the user holds the element its ref is on, as `createHoldRepeat` does: once
 * at the press, then again and again. The hold stops when the pointer goes up, leaves the element or is
 * cancelled, when the key goes up and when the element loses focus.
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
  const { start, stop, drop } = createHeldRepeat(onTrigger, options);
  const prevent = (event: Event) => {
    if (optionIfLoaded(() => options?.preventDefault) ?? true) event.preventDefault();
  };
  const startBy = (event: Event) => {
    prevent(event);
    start();
  };
  const ref = createElementAttachment<E, readonly HoldRepeatEvent[]>(
    (element: Element, events) => {
      const isKeyOfHold = ({ key }: KeyboardEvent) =>
        optionIfLoaded(() => holdsWith(access(options?.keys), key)) ?? false;
      const touch = { endsAt: Number.NEGATIVE_INFINITY };
      const touched = (then: () => void) => () => {
        touch.endsAt = Date.now();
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
              if (Date.now() - touch.endsAt >= emulatedMouseWithin) startBy(event);
            }),
            watchEvents(element, ["mouseup", "mouseleave"], stop),
          ]),
        touch: () =>
          disposeAll([
            watchEvents(element, ["touchstart"], touched(start), { passive: true }),
            watchEvents(element, ["touchend", "touchcancel"], touched(stop)),
          ]),
        keyboard: () =>
          disposeAll([
            watchEvents(element, ["keydown"], (event) => {
              if (!isKeyOfHold(event)) return;
              prevent(event);
              if (!event.repeat) start();
            }),
            watchEvents(element, ["keyup"], (event) => {
              if (isKeyOfHold(event)) stop();
            }),
            watchEvents(element, ["blur"], stop),
          ]),
      };
      return disposeAll([...events.map((event) => watch[event]()), drop]);
    },
    () => access(options?.events) ?? pointerAlone,
  );
  return { ref, start, stop };
}
