import { merge, onSettled, untrack } from "solid-js";
import { isWritten } from "#/src/part-attributes.ts";

const asked = (props: object) => {
  const given: unknown = Reflect.get(props, "autofocus");
  return isWritten(given) && given !== false;
};

export function focusOnceAdded<Part extends object>(props: object, part: Part): Part {
  if (!untrack(() => "autofocus" in props)) return part;
  let added: HTMLElement | undefined;
  const receive = (element: HTMLElement) => {
    if (!element.isConnected) added = element;
  };
  onSettled(() => {
    if (asked(props)) added?.focus();
  });
  return merge(part, { ref: [untrack(() => Reflect.get(part, "ref")) ?? [], receive] }) as Part;
}
