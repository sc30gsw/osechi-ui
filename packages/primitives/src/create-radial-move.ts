import { optionIfLoaded } from "#/src/internal-access.ts";
import { radialMoveAfter } from "#/src/internal-scrub-decisions.ts";
import {
  createScrub,
  type Point,
  type ScrubReturn,
  type ShouldStart,
} from "#/src/internal-scrub.ts";
import { normalizeRadialValue } from "#/src/normalize-radial-value.ts";
import type { MaybeAccessor } from "#/src/types.ts";

/** The callbacks are read when they are called. */
export type RadialMoveOptions = ShouldStart & {
  /**
   * The angle between two values, in degrees. `0` counts as `1`. Default `0.01`, also while it
   * loads.
   */
  step?: MaybeAccessor<number | undefined>;
  /** Called once when a drag ends, with its last value. A drag that got no value does not call it. */
  onChangeEnd?: (value: number) => void;
  /** Called when a drag starts, before its first value. */
  onScrubStart?: () => void;
  /** Called when a drag ends, after `onChangeEnd`. */
  onScrubEnd?: () => void;
};

export type RadialMoveReturn<E extends Element> = ScrubReturn<E>;

function angleOf(point: Point, element: Element): number {
  const { left, top, width, height } = element.getBoundingClientRect();
  const fromCenter = { x: point.x - (left + width / 2), y: point.y - (top + height / 2) };
  const degrees = Math.atan2(fromCenter.x, fromCenter.y) * (180 / Math.PI) + 180;
  return 360 - degrees;
}

/**
 * Follows a drag around the centre of the element its ref is on, by mouse or by touch, and gives
 * that ref and whether a drag is on. `onChange` gets the angle of the pointer in degrees, from `0`
 * at the top, clockwise, up to but not `360`, rounded to `step` as `normalizeRadialValue` does. It
 * gets it at the press, on every move, also outside the element, and at the release.
 *
 * At the release `onChangeEnd` then gets the same value, and `onScrubEnd` runs. When the browser
 * cancels the touch, or a branch takes the element away during a drag, there is no new value: both
 * run, `onChangeEnd` with the last one. Once the owner is disposed, nothing is called.
 * A callback that throws does not stop the ones after it. An error thrown as the element goes away
 * is caught by the `<Errored>` around the hook, and any other reaches the window.
 *
 * The element's touches do not scroll the page, and a drag selects no text. A press of any mouse
 * button starts a drag, unless `shouldStart` refuses it, and still moves focus as it would
 * without the drag. `active` is `false` on the server.
 *
 * It answers the pointer only. Give the element the `slider` role, its value and arrow keys, so
 * that the keyboard can do the same.
 *
 * ```tsx
 * const [angle, setAngle] = createSignal(0);
 * const { ref } = createRadialMove(setAngle, { step: 15, onChangeEnd: (value) => save(value) });
 * return <div ref={ref} style={{ rotate: `${angle()}deg` }} />;
 * ```
 */
export function createRadialMove<E extends Element = Element>(
  onChange: (value: number) => void,
  options?: RadialMoveOptions,
): RadialMoveReturn<E> {
  const last: { value?: number } = {};
  return createScrub(
    {
      options,
      after: radialMoveAfter,
      takesTheMousePress: false,
      heldTouch: (event) => event.touches[0],
      givesTheReleasePoint: true,
    },
    (name, element, point) => {
      if (name === "start") {
        last.value = undefined;
        options?.onScrubStart?.();
      }
      if (name === "changeEnd" && last.value !== undefined) options?.onChangeEnd?.(last.value);
      if (name === "end") options?.onScrubEnd?.();
      if (name !== "change") return;
      const step = optionIfLoaded(() => options?.step) ?? 0.01;
      const value = normalizeRadialValue(angleOf(point, element), step);
      last.value = value;
      onChange(value);
    },
  );
}
