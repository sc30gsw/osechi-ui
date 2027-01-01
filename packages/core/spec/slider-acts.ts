import type { Rendered } from "#/spec/format.ts";
import { keyOn, pressAt } from "#/spec/slider-gestures.ts";

export const part = (name: string) => ({ part: name });
export const thumbOf = ({ at }: Pick<Rendered, "at">) => at(part("thumb"));
export const aria = (rendered: Pick<Rendered, "at">, name: string) =>
  thumbOf(rendered).getAttribute(`aria-${name}`);
export const now = (rendered: Pick<Rendered, "at">) => Number(aria(rendered, "valuenow"));

const settled = () => new Promise((resolve) => setTimeout(resolve));

export async function press(element: Element, key: string, modifiers?: KeyboardEventInit) {
  const isTaken = keyOn(element, key, modifiers);
  await settled();
  return isTaken;
}

export const dragTo = ({ at }: Pick<Rendered, "at">, share: number, button?: number) =>
  pressAt(at(part("trackContainer")), share, button);

export const middleOf = (element: Element) => {
  const { left, width } = element.getBoundingClientRect();
  return left + width / 2;
};

export const fillOf = (element: Element, pseudo?: string) =>
  getComputedStyle(element, pseudo).backgroundColor;
