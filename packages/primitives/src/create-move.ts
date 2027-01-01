import { clampMovePosition, type MovePosition } from "#/src/clamp-move-position.ts";
import { optionIfLoaded } from "#/src/internal-access.ts";
import { moveAfter } from "#/src/internal-scrub-decisions.ts";
import {
  createScrub,
  type Point,
  type ScrubReturn,
  type ShouldStart,
} from "#/src/internal-scrub.ts";
import type { MaybeAccessor } from "#/src/types.ts";

/** What to ask before a drag, and to call when it starts and once it is over. Each is read when it is called. */
export type MoveHandlers = ShouldStart & {
  onScrubStart?: (position: MovePosition | undefined) => void;
  onScrubEnd?: () => void;
};

export type MoveReturn<E extends Element> = ScrubReturn<E>;

function positionIn(element: Element, point: Point, isRtl: boolean): MovePosition | undefined {
  const { left, top, width, height } = element.getBoundingClientRect();
  if (width === 0 || height === 0) return undefined;
  const { x, y } = clampMovePosition({ x: (point.x - left) / width, y: (point.y - top) / height });
  return { x: isRtl ? 1 - x : x, y };
}

/**
 * Follows a drag that starts on the element its ref is on, by mouse or by touch, and gives that
 * ref and whether a drag is on. `onChange` gets where the pointer is in the element, `x` and `y`
 * from `0` to `1`, at most once per animation frame, the first time in the frame after the press,
 * also when the pointer leaves the element. With `dir` as `rtl`, `x` counts from the right. An
 * element with no width or no height gives no position.
 *
 * `onScrubStart` runs at the press and gets its position, or `undefined` when the element gives
 * none. When the button or the finger lifts, or the browser cancels the touch, `onChange` gets the
 * last position if it still waits, and `onScrubEnd` runs in a task after it, so it reads the state
 * that `onChange` set. When a branch takes the element away during a drag, the drag ends there and
 * `onScrubEnd` runs. Once the owner is disposed, nothing is called.
 * A callback that throws does not stop the ones after it. An error thrown as the element goes away
 * is caught by the `<Errored>` around the hook, and any other reaches the window.
 *
 * The element's touches do not scroll the page, and a drag selects no text. A press of any mouse
 * button starts a drag, unless `shouldStart` refuses it, and moves no focus to the element: call
 * `focus()` in `onScrubStart` if it takes keys. `dir` counts as `ltr` while it loads. `active` is
 * `false` on the server.
 *
 * It answers the pointer only. Give the element a role, a value and arrow keys, or put a native
 * `<input type="range">` beside it, so that the keyboard can do the same.
 *
 * ```tsx
 * const [value, setValue] = createSignal(0.2);
 * const { ref, active } = createMove(({ x }) => setValue(x));
 * return <div ref={ref} data-active={active() ? "" : undefined}>{value()}</div>;
 * ```
 */
export function createMove<E extends Element = Element>(
  onChange: (position: MovePosition) => void,
  handlers?: MoveHandlers,
  dir?: MaybeAccessor<"ltr" | "rtl" | undefined>,
): MoveReturn<E> {
  return createScrub(
    {
      options: handlers,
      after: moveAfter,
      takesTheMousePress: true,
      heldTouch: (event) => event.changedTouches[0],
      givesTheReleasePoint: false,
    },
    (name, element, point) => {
      if (name === "end") {
        handlers?.onScrubEnd?.();
        return;
      }
      const isRtl = optionIfLoaded(() => dir) === "rtl";
      const position = positionIn(element, point, isRtl);
      if (name === "start") handlers?.onScrubStart?.(position);
      else if (position) onChange(position);
    },
  );
}
