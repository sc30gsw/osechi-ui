import type { Rendered } from "#/spec/format.ts";

export const part = (name: string) => ({ part: name });
export const thumbOf = ({ at }: Pick<Rendered, "at">) => at(part("thumb"));
export const aria = (rendered: Pick<Rendered, "at">, name: string) =>
  thumbOf(rendered).getAttribute(`aria-${name}`);
export const now = (rendered: Pick<Rendered, "at">) => Number(aria(rendered, "valuenow"));

const settled = () => new Promise((resolve) => setTimeout(resolve));

export async function press(element: Element, key: string, modifiers: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
    ...modifiers,
  });
  element.dispatchEvent(event);
  await settled();
  return event.defaultPrevented;
}

const later = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

export async function dragTo({ at }: Pick<Rendered, "at">, share: number, button = 0) {
  const area = at(part("trackContainer"));
  const { left, top, width, height } = area.getBoundingClientRect();
  const place = { clientX: left + width * share, clientY: top + height / 2 };
  area.dispatchEvent(
    new MouseEvent("mousedown", { ...place, button, bubbles: true, cancelable: true }),
  );
  await later();
  document.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  await later();
}

export const middleOf = (element: Element) => {
  const { left, width } = element.getBoundingClientRect();
  return left + width / 2;
};

export const backgroundOf = (element: Element, pseudo?: string) =>
  getComputedStyle(element, pseudo).backgroundColor;
