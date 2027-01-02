import { createSignal } from "solid-js";
import { type Behaviour, toolbar } from "#/src/headless.ts";

const { root } = toolbar.slots;

export function withholdFieldsetDisabled(behaviour: Behaviour<typeof toolbar>): () => boolean {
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
              set: ({ formDisabled, ...rest }, delivered) => {
                if (formDisabled !== undefined) setIsDisabled(formDisabled);
                part.store.set(rest, delivered);
              },
            },
          }),
      } satisfies typeof root,
    },
  });
  return isDisabled;
}
