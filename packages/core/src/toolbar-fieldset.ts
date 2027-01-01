import { createSignal } from "solid-js";
import type { Behaviour, toolbar } from "#/src/headless.ts";

export function createFieldsetState(
  behaviour: Behaviour<typeof toolbar>,
  { root }: (typeof toolbar)["slots"],
): () => boolean {
  const [isDisabled, setIsDisabled] = createSignal(false, { ownedWrite: true });
  behaviour.use({
    slots: {
      root: {
        ...root,
        bind: (element, part) =>
          root.bind?.(element, {
            ...part,
            store: {
              ...part.store,
              set: ({ formDisabled, ...rest }) => {
                if (formDisabled !== undefined) setIsDisabled(formDisabled);
                part.store.set(rest);
              },
            },
          }),
      } satisfies typeof root,
    },
  });
  return isDisabled;
}
