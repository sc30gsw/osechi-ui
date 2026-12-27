import { createShownValue } from "@osechi/core/authoring";
import { untrack } from "solid-js";

type Staged<T> = { readonly over: T; readonly value: T };

export function createStagedValue<T>(options: Parameters<typeof createShownValue<T>>[0]) {
  const [value, setValue, controlled, setValueInEffect] = createShownValue<T>(options);
  let staged: Staged<T> | undefined;
  const askThrough = (set: (next: T) => void) => (next: T) => {
    staged = untrack(controlled) ? undefined : { over: untrack(value), value: next };
    set(next);
  };
  return {
    value,
    controlled,
    latest: () => {
      const shown = untrack(value);
      return staged?.over === shown && !untrack(controlled) ? staged.value : shown;
    },
    ask: askThrough(setValue),
    askInEffect: askThrough(setValueInEffect),
  };
}
