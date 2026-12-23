import { createElementAttachment } from "#/src/internal-attachment.ts";
import type { RefSetter } from "#/src/types.ts";

export function createElementHolder<E extends Element>(
  letGo: () => void = () => undefined,
): [ref: RefSetter<E>, held: () => E | undefined] {
  const holder: { element?: E } = {};
  const ref = createElementAttachment<E, undefined>(
    (element) => {
      holder.element = element;
      return () => {
        holder.element = undefined;
        letGo();
      };
    },
    () => undefined,
  );
  return [ref, () => holder.element];
}
