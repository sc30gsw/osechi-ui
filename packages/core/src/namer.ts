import { isServer } from "@solidjs/web";
import { createSignal, createUniqueId, onCleanup } from "solid-js";

export type Namer = {
  readonly current: () => string | undefined;
  readonly add: (given: () => unknown) => () => string;
};

export function createNamer(firstId: () => string): Namer {
  let ids: readonly (() => string)[] = [];
  const [changed, setChanged] = createSignal(0, { ownedWrite: true });
  const change = (next: readonly (() => string)[]) => {
    ids = next;
    if (!isServer) setChanged((count) => count + 1);
  };
  return {
    current: () => {
      changed();
      return ids[0]?.();
    },
    add: (given) => {
      const laterId = createUniqueId();
      const fallback = ids.length === 0 ? firstId : () => laterId;
      const id = () => {
        const own = given();
        return typeof own === "string" ? own : fallback();
      };
      change([...ids, id]);
      if (!isServer) onCleanup(() => change(ids.filter((each) => each !== id)));
      return id;
    },
  };
}
