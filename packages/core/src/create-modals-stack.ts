import { createSignal, type Signal } from "solid-js";

/** @public */
export type ModalsStack<Id extends string> = {
  /** Whether each Modal is open. */
  readonly state: Readonly<Record<Id, boolean>>;
  open: (id: Id) => void;
  close: (id: Id) => void;
  toggle: (id: Id) => void;
  closeAll: () => void;
  /** The props that tie a Modal to this stack: `<Modal {...stack.register("a")} />`. */
  register: (id: Id) => {
    readonly opened: boolean;
    readonly onClose: () => void;
    readonly stackId: Id;
  };
};

/** @public */
export function createModalsStack<const Id extends string>(ids: readonly Id[]): ModalsStack<Id> {
  const flags = Object.fromEntries(ids.map((id) => [id, createSignal(false)])) as Record<
    Id,
    Signal<boolean>
  >;
  const state = Object.defineProperties(
    {},
    Object.fromEntries(
      ids.map((id) => [id, { enumerable: true, get: () => flags[id][0]() }] as const),
    ),
  ) as Record<Id, boolean>;
  const set = (id: Id, opened: boolean) => flags[id][1](opened);
  const close = (id: Id) => set(id, false);
  return {
    state,
    open: (id) => set(id, true),
    close,
    toggle: (id) => flags[id][1]((opened) => !opened),
    closeAll: () => {
      for (const id of ids) close(id);
    },
    register: (id) => ({
      get opened() {
        return flags[id][0]();
      },
      onClose: () => close(id),
      stackId: id,
    }),
  };
}
