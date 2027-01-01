import { isServer } from "@solidjs/web";
import { type Accessor, createSignal, onCleanup } from "solid-js";

type Presence = {
  readonly isPresent: Accessor<boolean>;
  readonly join: () => void;
};

export function createPresence(): Presence {
  const [count, setCount] = createSignal(0, { ownedWrite: true });
  return {
    isPresent: () => count() > 0,
    join: () => {
      if (isServer) return;
      setCount((now) => now + 1);
      onCleanup(() => setCount((now) => now - 1));
    },
  };
}
