import { isServer } from "@solidjs/web";
import { type Accessor, createSignal, onCleanup } from "solid-js";

type MountedParts = {
  readonly isAnyMounted: Accessor<boolean>;
  readonly join: () => void;
};

export function createMountedParts(): MountedParts {
  const [count, setCount] = createSignal(0, { ownedWrite: true });
  return {
    isAnyMounted: () => count() > 0,
    join: () => {
      if (isServer) return;
      setCount((now) => now + 1);
      onCleanup(() => setCount((now) => now - 1));
    },
  };
}
