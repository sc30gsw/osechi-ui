import type { JSX } from "@solidjs/web";
import { createMemo, createSignal } from "solid-js";
import { ModalStackContext, type StackMember } from "#/src/modal-stack-context.ts";
import {
  depthOf,
  dimFades,
  dimmedBy,
  hasOthers,
  isHidden,
  sizedBy,
  stackAfter,
  type StackState,
} from "#/src/modal-stack.ts";

/** @public */
export type ModalStackProps = {
  /** The Modals that share the stack, each with or without a `stackId`. The stack renders no element of its own. */
  children: JSX.Element;
  /** How many Modals under the top one stay in sight, 5 unless given. Each peeks out above the one over it, and the deeper ones are hidden. */
  maxDepth?: number;
  /** On unless `false`: the Modals under the top one peek out above it as cards. `false` hides them. */
  withStackTransform?: boolean;
};

const defaultMaxDepth = 5;

const emptyStack: StackState = { open: [], leaving: [], lastOpen: [] };

/** @public */
export function ModalStack(props: ModalStackProps): JSX.Element {
  const [members, setMembers] = createSignal<readonly StackMember[]>([], { ownedWrite: true });
  const idsWhere = (holds: (member: StackMember) => boolean) =>
    members()
      .filter(holds)
      .map((member) => member.id());
  const stack = createMemo<StackState>((before = emptyStack) =>
    stackAfter(before, {
      opened: idsWhere((member) => member.opened()),
      present: idsWhere((member) => member.present()),
    }),
  );
  const drawsCards = () => props.withStackTransform !== false;
  return (
    <ModalStackContext
      value={{
        add: (member) => {
          setMembers((current) => [...current, member]);
          return () => setMembers((current) => current.filter((each) => each !== member));
        },
        drawsCards,
        depthOf: (id) => depthOf(stack(), id),
        isHidden: (id) =>
          isHidden(stack(), id, drawsCards() ? (props.maxDepth ?? defaultMaxDepth) : 0),
        hasOthers: (id) => hasOthers(stack(), id),
        dims: (id) => (dimmedBy(stack()) ?? id) === id,
        dimFades: (id) => dimFades(stack(), id),
        top: () => {
          const top = sizedBy(stack());
          return members().find((member) => member.id() === top);
        },
      }}
    >
      {props.children}
    </ModalStackContext>
  );
}
