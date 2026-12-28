import { flush, untrack } from "solid-js";
import { optionIfLoaded, undoneIfItThrows } from "#/src/internal-access.ts";
import { createElementValue } from "#/src/internal-browser-value.ts";
import {
  type DragGesture,
  type DragRules,
  type DragSignal,
  dragAfter,
} from "#/src/internal-drag-decisions.ts";
import { createOwnedRun } from "#/src/internal-command.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { holdNativeGestures } from "#/src/internal-native-gesture-hold.ts";
import type { BrowserValue, DragState, MaybeAccessor, RefSetter } from "#/src/types.ts";

/** Each option is read when a pointer event needs it, and is its default while it loads. */
export type DragOptions = {
  /**
   * The axis the drag follows: `"x"`, `"y"`, or `"lock"` for the one the pointer moves along first,
   * once it is further than `axisThreshold`. Both when left out.
   */
  axis?: MaybeAccessor<"x" | "y" | "lock" | undefined>;
  /** How far the pointer must pass before `"lock"` picks an axis, in pixels. Default `1`. */
  axisThreshold?: MaybeAccessor<number | undefined>;
  /** Whether a short press is told as a tap, one before `threshold` included. Default `false`. */
  filterTaps?: MaybeAccessor<boolean | undefined>;
  /** How far a tap stays under, in pixels. Default `3`. */
  tapThreshold?: MaybeAccessor<number | undefined>;
  /** How far the pointer must move to start the drag, in pixels, for both axes or each. Default `0`. */
  threshold?: MaybeAccessor<number | readonly [x: number, y: number] | undefined>;
  /** Whether a press can start a drag. One that is going on goes on. Default `true`. */
  enabled?: MaybeAccessor<boolean | undefined>;
};

export type DragReturn<E extends Element> = {
  ref: RefSetter<E>;
  active: BrowserValue<boolean>;
};

const signalOf = {
  pointerdown: "down",
  pointermove: "move",
  pointerup: "up",
  pointercancel: "cancel",
} as const;

function signalFrom(event: PointerEvent): DragSignal {
  return {
    type: signalOf[event.type as keyof typeof signalOf],
    pointer: event.pointerId,
    at: [event.clientX, event.clientY],
    time: event.timeStamp,
  };
}

/**
 * Follows a pointer, a mouse, a pen or a finger, that drags the element its ref is on, and returns
 * that ref and whether a drag is active. It moves nothing itself: `handler` gets what the drag is
 * doing, and the page decides what to do with it.
 *
 * A press with the primary button starts a gesture. With no `threshold` it is active at once and
 * calls `handler`, and otherwise once the pointer has moved that far along either axis. The gesture
 * follows its own pointer anywhere on the page until it goes up, or the browser cancels it, and a
 * second pointer changes nothing. The last call has `last`. A press that ends before `threshold`
 * calls `handler` only with `filterTaps`. One that the browser cancels calls it with `canceled`, at
 * the last position the pointer was seen at. No text is selected while the pointer is down, but in
 * a field or in a closed shadow root inside the element, and the browser's own drag of selected
 * text, an image, a link or a `draggable` element does not start. Every event is read in the
 * capture phase, so a widget inside that stops them hides nothing.
 *
 * On a touch screen, give the element `touch-action: none`, or `pan-y` for an `"x"` drag, or the
 * browser scrolls the page and cancels the gesture. A drag needs a way to do the same with a single
 * press or the keyboard too (WCAG 2.5.7 and 2.1.1).
 *
 * An option that throws ends the gesture as `cancel` does, and the error reaches the browser.
 *
 * `active` is `false` on the server. When the element leaves the page with its branch, or the owner
 * is disposed, the gesture is dropped and `handler` is not called.
 *
 * ```tsx
 * const { ref, active } = createDrag(({ movement: [x, y] }) => setOffset({ x, y }));
 * return <div ref={ref} data-dragging={active()} />;
 * ```
 */
export function createDrag<E extends Element = Element>(
  handler: (state: DragState) => void,
  options?: DragOptions,
): DragReturn<E> {
  const whileOwned = createOwnedRun();
  const [ref, active] = createElementValue<E, boolean>(
    false,
    () => false,
    (element, deliver) => {
      const page = element.ownerDocument;
      const state: {
        attached: boolean;
        gesture: DragGesture | undefined;
        stopFollowing: () => void;
      } = {
        attached: true,
        gesture: undefined,
        stopFollowing: () => undefined,
      };
      const rules = (): DragRules => ({
        axis: optionIfLoaded(() => options?.axis),
        threshold: optionIfLoaded(() => options?.threshold) ?? 0,
        axisThreshold: optionIfLoaded(() => options?.axisThreshold) ?? 1,
        filterTaps: optionIfLoaded(() => options?.filterTaps) ?? false,
        tapThreshold: optionIfLoaded(() => options?.tapThreshold) ?? 3,
      });
      const drop = () => {
        state.gesture = undefined;
        state.stopFollowing();
        state.stopFollowing = () => undefined;
      };
      const cancel = () => {
        if (!state.gesture) return;
        drop();
        deliver(false);
      };
      const take = (event: PointerEvent) => {
        const current = undoneIfItThrows(rules, cancel);
        const { gesture, report } = dragAfter(state.gesture, signalFrom(event), current);
        if (!gesture) drop();
        else if (!state.gesture) state.stopFollowing = follow(event);
        state.gesture = gesture;
        deliver(gesture?.active ?? false);
        if (!report) return;
        flush();
        if (state.attached && state.gesture === gesture) {
          untrack(() => handler({ ...report, cancel, event }));
        }
      };
      const follow = (press: PointerEvent) =>
        disposeAll([
          watchEvents(page, ["pointermove", "pointerup", "pointercancel"], (event) =>
            whileOwned(() => take(event)),
          ),
          holdNativeGestures(press),
        ]);
      return disposeAll([
        watchEvents<Element, "pointerdown">(element, ["pointerdown"], (event) => {
          if (state.gesture || event.button !== 0) return;
          whileOwned(() => {
            if (optionIfLoaded(() => options?.enabled) !== false) take(event);
          });
        }),
        () => {
          state.attached = false;
          drop();
        },
      ]);
    },
  );
  return { ref, active };
}
