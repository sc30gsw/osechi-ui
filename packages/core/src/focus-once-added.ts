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
  let joined: readonly [given: unknown, both: unknown] = [undefined, receive];
  const joinedWith = (given: unknown) => {
    if (joined[0] !== given) joined = [given, [given, receive]];
    return joined[1];
  };
  return merge(part, {
    get ref() {
      const given: unknown = Reflect.get(part, "ref");
      return "autofocus" in props ? joinedWith(given) : given;
    },
  }) as Part;
}

export function ownFieldRef(props: object): () => unknown {
  const field = focusOnceAdded(props, {
    get ref(): unknown {
      return Reflect.get(props, "ref");
    },
  });
  return () => field.ref;
}
