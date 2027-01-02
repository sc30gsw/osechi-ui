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

export async function pressPlace(area: Element, place: MouseEventInit) {
  area.dispatchEvent(new MouseEvent("mousedown", { ...place, bubbles: true, cancelable: true }));
  await later();
  document.dispatchEvent(new MouseEvent("mouseup", { ...place, bubbles: true }));
  await later();
}

export async function pressAt(area: Element, share: number, button = 0) {
  const { left, top, width, height } = area.getBoundingClientRect();
  await pressPlace(area, { clientX: left + width * share, clientY: top + height / 2, button });
}

export async function pressAround(area: Element, degrees: number, button = 0) {
  const { left, top, width, height } = area.getBoundingClientRect();
  const turn = (degrees * Math.PI) / 180;
  await pressPlace(area, {
    clientX: left + width / 2 + Math.sin(turn) * (width / 3),
    clientY: top + height / 2 - Math.cos(turn) * (height / 3),
    button,
  });
}
