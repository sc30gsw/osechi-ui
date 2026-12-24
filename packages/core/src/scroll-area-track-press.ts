/**
 * The SDK takes the thumb to a press on the track only with Alt held, and pages otherwise. This gives
 * the SDK the same press with Alt, on the scrollbar alone, and leaves the user's own event as it was.
 * It has to be added before the SDK's own listener.
 */
export function goToThePress(press: PointerEvent): void {
  const { currentTarget: scrollbar, pointerType } = press;
  if (press.altKey || press.defaultPrevented || pointerType === "touch") return;
  const withAlt = new PointerEvent(press.type, {
    altKey: true,
    button: press.button,
    buttons: press.buttons,
    cancelable: true,
    clientX: press.clientX,
    clientY: press.clientY,
    isPrimary: press.isPrimary,
    pointerId: press.pointerId,
    pointerType,
  });
  const taken = scrollbar?.dispatchEvent(withAlt) === false;
  if (taken) press.preventDefault();
}
