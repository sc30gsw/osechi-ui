/**
 * The SDK takes the thumb to a press on the track only with Alt held, and pages otherwise. This says
 * that Alt is held for as long as the scrollbar itself hears the press, so every other element hears it
 * as the user made it. It has to be added before the SDK's own listener.
 */
export function goToThePress(press: PointerEvent): void {
  const { currentTarget: scrollbar } = press;
  if (press.altKey || press.defaultPrevented) return;
  Object.defineProperty(press, "altKey", { get: () => press.currentTarget === scrollbar });
}

/**
 * The SDK takes the wheel over a scrollbar both ways. This says that the wheel does not turn across the
 * scrollbar for as long as the scrollbar itself hears it. The turn is read each time, because Firefox
 * gives a wheel in pixels only after a listener reads one before its unit. It has to be added before
 * the SDK's own listener.
 */
export function wheelAlong(orientation: "horizontal" | "vertical") {
  const across = orientation === "vertical" ? "deltaX" : "deltaY";
  return (wheel: WheelEvent): void => {
    const { currentTarget: scrollbar } = wheel;
    Object.defineProperty(wheel, across, {
      configurable: true,
      get: () => {
        const turned: number = Reflect.get(WheelEvent.prototype, across, wheel);
        return wheel.currentTarget === scrollbar ? 0 : turned;
      },
    });
  };
}
