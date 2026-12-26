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
