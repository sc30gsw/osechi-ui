import { createElementAttachment } from "#/src/internal-attachment.ts";
import type { RefSetter } from "#/src/types.ts";

export function createElementHolder<E extends Element>(
  letGo: (element: E) => void = () => undefined,
): [ref: RefSetter<E>, held: () => E | undefined] {
  const holder: { given?: E; attached?: E } = {};
  const attach = createElementAttachment<E, undefined>(
    (element) => {
      holder.attached = element;
      return () => {
        holder.attached = undefined;
        if (holder.given === element) holder.given = undefined;
        letGo(element);
      };
    },
    () => undefined,
  );
  return [
    (element) => {
      holder.given = element;
      attach(element);
    },
    () => (holder.given?.isConnected ? holder.given : holder.attached),
  ];
}
