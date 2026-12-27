import { createSignal } from "solid-js";

export function createKept<T extends object | string | null | undefined>(first: T) {
  const [shown, show] = createSignal<{ readonly value: T }>({ value: first }, { ownedWrite: true });
  let now = first;
  return {
    shown: () => shown().value,
    now: () => now,
    newest: () => {
      shown();
      return now;
    },
    keep: (value: T) => {
      now = value;
      show({ value });
    },
  };
}
