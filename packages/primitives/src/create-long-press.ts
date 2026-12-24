import { untrack } from "solid-js";
import { optionIfLoaded, undoneIfItThrows } from "#/src/internal-access.ts";
import { createElementAttachment } from "#/src/internal-attachment.ts";
import { createOwnedRun } from "#/src/internal-command.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import {
  type LongPress,
  type LongPressCall,
  type LongPressInput,
  type LongPressSignal,
  longPressAfter,
  movedTooFar,
} from "#/src/internal-long-press-decisions.ts";
import { type PointOnPage, pointOf } from "#/src/internal-point.ts";
import type { MaybeAccessor, RefSetter } from "#/src/types.ts";

/** Runs with the `mousedown` or `touchstart` that started the press, or the event that ended it. */
export type LongPressHandler = (event: MouseEvent | TouchEvent) => void;

/**
 * Each callback is read when it is called. Each other option is read when an event needs it, and is
 * its default while it loads.
 */
export type LongPressOptions = {
  /** How long a press must last to be a long press, in milliseconds. Default `400`. */
  threshold?: MaybeAccessor<number | undefined>;
  /** The inputs that can start a press. Default `["mouse", "touch"]`. */
  events?: MaybeAccessor<readonly LongPressInput[] | undefined>;
  /**
   * Whether a pointer that moves away cancels the press before `threshold`: a number is how many
   * pixels from its start it may move, and `true` is `10`. Default `false`.
   */
  cancelOnMove?: MaybeAccessor<boolean | number | undefined>;
  /** Called when a press starts. */
  onStart?: LongPressHandler;
  /** Called when a long press ends. */
  onFinish?: LongPressHandler;
  /** Called when a press ends before `threshold`. */
  onCancel?: LongPressHandler;
};

const everyInput: readonly LongPressInput[] = Object.freeze(["mouse", "touch"] as const);
const endsOf = {
  mouse: ["mouseup", "mouseleave"],
  touch: ["touchend", "touchcancel"],
} as const;

/**
 * Calls `onLongPress` when the user presses the element its ref is on, with the mouse or a finger,
 * and holds it for `threshold`, and returns that ref. It is called with the `mousedown` or
 * `touchstart` that started the press.
 *
 * A press ends with `mouseup`, `mouseleave`, `touchend` or `touchcancel`, and with a move that
 * `cancelOnMove` does not allow. `onFinish` is called for an end after `onLongPress`, and
 * `onCancel` for one before it. A second mouse button or finger starts no second press. Any mouse
 * button starts one. A browser sends mouse events after a tap, so a tap calls `onStart` and
 * `onCancel` twice, unless `events` names one input. Every event is read in the capture phase, so a
 * widget inside that stops them hides nothing.
 *
 * When the element leaves the page with its branch, or the owner is disposed, the press is dropped
 * and nothing more is called. Nothing is added on the server.
 *
 * ```tsx
 * const ref = createLongPress(() => setMenuOpened(true));
 * return <button ref={ref}>Hold for options</button>;
 * ```
 */
export function createLongPress<E extends Element = Element>(
  onLongPress: LongPressHandler,
  options?: LongPressOptions,
): RefSetter<E> {
  const whileOwned = createOwnedRun();
  return createElementAttachment<E, undefined>(
    (element: Element) => {
      const state: {
        press: LongPress;
        startedAt: PointOnPage | undefined;
        timer: ReturnType<typeof setTimeout> | undefined;
      } = { press: { phase: "idle" }, startedAt: undefined, timer: undefined };
      const callbackOf = (call: LongPressCall): LongPressHandler | undefined => {
        if (call === "none") return undefined;
        return call === "onLongPress" ? onLongPress : options?.[call];
      };
      const drop = () => {
        clearTimeout(state.timer);
        state.press = { phase: "idle" };
      };
      const take = (signal: LongPressSignal, event: MouseEvent | TouchEvent) => {
        const events =
          undoneIfItThrows(() => optionIfLoaded(() => options?.events), drop) ?? everyInput;
        const { press, call } = longPressAfter(state.press, signal, events);
        if (call === "onStart") {
          const threshold = optionIfLoaded(() => options?.threshold) ?? 400;
          state.startedAt = pointOf(event);
          state.timer = setTimeout(() => take({ type: "held" }, event), threshold);
        }
        if (call === "onCancel") clearTimeout(state.timer);
        state.press = press;
        untrack(() => callbackOf(call)?.(event));
      };
      const moved = (input: LongPressInput, event: MouseEvent | TouchEvent) => {
        const at = pointOf(event);
        if (state.press.phase !== "pressed" || !at || !state.startedAt) return;
        if (
          movedTooFar(state.startedAt, at, optionIfLoaded(() => options?.cancelOnMove) ?? false)
        ) {
          take({ type: "tooFar", input }, event);
        }
      };
      const passive = { passive: true };
      return disposeAll([
        watchEvents(element, ["mousedown"], (event) =>
          whileOwned(() => take({ type: "start", input: "mouse" }, event)),
        ),
        watchEvents(element, endsOf.mouse, (event) =>
          whileOwned(() => take({ type: "end", input: "mouse" }, event)),
        ),
        watchEvents(element, ["mousemove"], (event) => whileOwned(() => moved("mouse", event))),
        watchEvents(
          element,
          ["touchstart"],
          (event) => whileOwned(() => take({ type: "start", input: "touch" }, event)),
          passive,
        ),
        watchEvents(element, endsOf.touch, (event) =>
          whileOwned(() => take({ type: "end", input: "touch" }, event)),
        ),
        watchEvents(
          element,
          ["touchmove"],
          (event) => whileOwned(() => moved("touch", event)),
          passive,
        ),
        drop,
      ]);
    },
    () => undefined,
  );
}
