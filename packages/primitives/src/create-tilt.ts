import { optionIfLoaded } from "#/src/internal-access.ts";
import { createElementValue, mapBrowserValue } from "#/src/internal-browser-value.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { viewOf } from "#/src/internal-node.ts";
import { level, tiltAfter, type TiltReading, type TiltSignal } from "#/src/internal-tilt.ts";
import type { BrowserValue, MaybeAccessor, RefSetter } from "#/src/types.ts";

/** What `roll` and `tilt` come from: the mouse, or the device's orientation. */
export type TiltSource = TiltReading["source"];

/** Each adjust function gets the plain value and gives the one the page reads. */
export type TiltOptions = {
  /** Follow the mouse over the whole page, not only over the element. Default `false`. */
  trackWindow?: MaybeAccessor<boolean | undefined>;
  /**
   * Whether `roll` and `tilt` go back to `0` when the mouse leaves the element. Default `true`.
   * It does nothing with `trackWindow`.
   */
  resetOnLeave?: MaybeAccessor<boolean | undefined>;
  deviceOrientationRollAdjust?: (value: number) => number;
  deviceOrientationTiltAdjust?: (value: number) => number;
  mouseRollAdjust?: (value: number) => number;
  mouseTiltAdjust?: (value: number) => number;
};

export type TiltReturn<E extends Element> = {
  ref: RefSetter<E>;
  /** From the mouse `-0.5` to `0.5` over the element, positive above its centre. */
  roll: BrowserValue<number>;
  /** From the mouse `-0.5` to `0.5` over the element, positive to the right of its centre. */
  tilt: BrowserValue<number>;
  /** What `roll` and `tilt` come from. */
  source: BrowserValue<TiltSource>;
};

/**
 * How far the mouse is from the centre of the element its ref is on, or how the device is turned,
 * for a card that tilts. On a device that reports its orientation, `roll` is `-beta / 90` and
 * `tilt` is `gamma / 90`, and the mouse counts no more. A first report that is empty or flat is
 * no sign of a sensor and changes nothing. Some browsers report the orientation only after the
 * page asks for permission, which this does not do. Firefox writes a warning to its console that
 * the orientation sensor is deprecated.
 *
 * The options are live, and an adjust function runs again when a signal it reads changes. With no
 * element, on the server, and when the ref moves to another element, `roll` and `tilt` are `0`
 * before the adjust functions and `source` is `mouse`.
 *
 * Movement can make people ill, so leave the element still when `createReducedMotion()` is `true`.
 *
 * ```tsx
 * const { ref, roll, tilt } = createTilt({ mouseRollAdjust: (value) => value * 20 });
 * return <div ref={ref} style={{ rotate: `x ${roll()}deg` }} />;
 * ```
 */
export function createTilt<E extends Element = Element>(options?: TiltOptions): TiltReturn<E> {
  const [ref, reading] = createElementValue<E, TiltReading>(
    level,
    () => level,
    (element, deliver) => {
      const view = viewOf(element) ?? window;
      const state = { held: level };
      const tracksWindow = () => optionIfLoaded(() => options?.trackWindow);
      const take = (signal: TiltSignal) => {
        state.held = tiltAfter(state.held, signal);
        deliver(state.held);
      };
      const moved = (event: MouseEvent) =>
        take({
          type: "moved",
          x: event.clientX,
          y: event.clientY,
          box: element.getBoundingClientRect(),
        });
      return disposeAll([
        watchEvents<Window, "deviceorientation">(view, ["deviceorientation"], (event) =>
          take({ type: "oriented", beta: event.beta, gamma: event.gamma }),
        ),
        watchEvents<Window, "mousemove">(view, ["mousemove"], (event) => {
          if (tracksWindow()) moved(event);
        }),
        watchEvents<Element, "mousemove">(element, ["mousemove"], (event) => {
          if (!tracksWindow()) moved(event);
        }),
        watchEvents<Element, "mouseleave">(element, ["mouseleave"], () => {
          if (!tracksWindow() && (optionIfLoaded(() => options?.resetOnLeave) ?? true)) {
            take({ type: "left" });
          }
        }),
      ]);
    },
  );
  return {
    ref,
    roll: mapBrowserValue(reading, ({ source, roll }) => {
      const adjust =
        source === "mouse" ? options?.mouseRollAdjust : options?.deviceOrientationRollAdjust;
      return adjust ? adjust(roll) : roll;
    }),
    tilt: mapBrowserValue(reading, ({ source, tilt }) => {
      const adjust =
        source === "mouse" ? options?.mouseTiltAdjust : options?.deviceOrientationTiltAdjust;
      return adjust ? adjust(tilt) : tilt;
    }),
    source: mapBrowserValue(reading, ({ source }) => source),
  };
}
