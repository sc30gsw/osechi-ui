export function keyOn(element: Element, key: string, modifiers: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
    ...modifiers,
  });
  element.dispatchEvent(event);
  return event.defaultPrevented;
}

const later = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

export async function pressAt(area: Element, share: number, button = 0) {
  const { left, top, width, height } = area.getBoundingClientRect();
  const place = { clientX: left + width * share, clientY: top + height / 2 };
  area.dispatchEvent(
    new MouseEvent("mousedown", { ...place, button, bubbles: true, cancelable: true }),
  );
  await later();
  document.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  await later();
}
