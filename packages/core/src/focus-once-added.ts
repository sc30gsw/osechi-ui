import { merge, onSettled } from "solid-js";
import { isWritten } from "#/src/part-attributes.ts";

const asked = (props: object) => {
  const given: unknown = Reflect.get(props, "autofocus");
  return isWritten(given) && given !== false;
};

const isMadeHere = (given: unknown): given is HTMLElement =>
  given instanceof HTMLElement && !given.isConnected;

export function focusOnceAdded<Part extends object>(props: object, part: Part): Part {
  let added: HTMLElement | undefined;
  const receive = (given: unknown) => {
    if (isMadeHere(given)) added = given;
  };
  onSettled(() => {
    if (added !== undefined && asked(props)) added.focus();
  });
  return merge(part, {
    get ref() {
      const given: unknown = Reflect.get(part, "ref");
      return "autofocus" in props ? [given ?? [], receive] : given;
    },
  }) as Part;
}
