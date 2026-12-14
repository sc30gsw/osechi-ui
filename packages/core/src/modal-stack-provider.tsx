import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";
import { ModalStackContext } from "#/src/modal-stack-context.ts";
import { isCovered, type StackChange, stackAfter } from "#/src/modal-stack.ts";

export type ModalStackProps = {
  /** The Modals that share the stack. Each one names itself with `stackId`. The stack renders no element of its own. */
  children: JSX.Element;
};

export function ModalStack(props: ModalStackProps): JSX.Element {
  let stack: readonly string[] = [];
  const [changes, noteChange] = createSignal(0, { ownedWrite: true });
  const move = (change: StackChange) => {
    const next = stackAfter(stack, change);
    if (next.length === stack.length) return;
    stack = next;
    noteChange((count) => count + 1);
  };
  return (
    <ModalStackContext
      value={{
        add: (id) => move({ opens: id }),
        remove: (id) => move({ closes: id }),
        isCovered: (id) => {
          changes();
          return isCovered(stack, id);
        },
      }}
    >
      {props.children}
    </ModalStackContext>
  );
}
