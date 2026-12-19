import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";
import { ModalStackContext } from "#/src/modal-stack-context.ts";
import { isCovered, stackAfter } from "#/src/modal-stack.ts";

/** @public */
export type ModalStackProps = {
  /** The Modals that share the stack. Each one names itself with `stackId`. The stack renders no element of its own. */
  children: JSX.Element;
};

/** @public */
export function ModalStack(props: ModalStackProps): JSX.Element {
  const [stack, setStack] = createSignal<readonly string[]>([], { ownedWrite: true });
  return (
    <ModalStackContext
      value={{
        add: (id) => setStack((current) => stackAfter(current, { opens: id })),
        remove: (id) => setStack((current) => stackAfter(current, { closes: id })),
        isCovered: (id) => isCovered(stack(), id),
      }}
    >
      {props.children}
    </ModalStackContext>
  );
}
