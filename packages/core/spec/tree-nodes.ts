import type { Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

export const settle = () => new Promise((resolve) => setTimeout(resolve));

export const libraryOf = ({ exports }: Rendered) => exports as unknown as typeof Library;

export const nodeIn = (root: Element, value: string) => {
  const found = root.querySelector<HTMLElement>(`[role="treeitem"][data-value="${value}"]`);
  if (found === null) throw new Error(`The tree shows no ${value}.`);
  return found;
};

export const labelIn = (root: Element, value: string) => {
  const found = nodeIn(root, value).querySelector<HTMLElement>(":scope > [data-value]");
  if (found === null) throw new Error(`The node ${value} has no row.`);
  return found;
};

export const press = async (element: HTMLElement) => {
  element.click();
  await settle();
};

export const pressKey = async (element: HTMLElement, key: string) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  element.dispatchEvent(event);
  await settle();
  return event.defaultPrevented;
};

export const valuesIn = (root: Element) =>
  [...root.querySelectorAll('[role="treeitem"]')].map((item) => item.getAttribute("data-value"));
