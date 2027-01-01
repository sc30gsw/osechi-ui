import { createHeldValue, pressUnderWay } from "@osechi/core/authoring";
import { merge, onCleanup, untrack } from "solid-js";

type Staged<T> = { readonly over: T; readonly value: T };

export function createStagedValue<T>(options: Parameters<typeof createHeldValue<T>>[0]) {
  let changes = 0;
  let isGone = false;
  onCleanup(() => {
    isGone = true;
  });
  const tell = (next: T) => {
    changes += 1;
    const change = changes;
    const press = pressUnderWay();
    if (press === undefined) {
      options.onChange?.(next);
      return;
    }
    press.tellAStep(controlled, () => {
      if (change === changes) options.onChange?.(next);
    });
  };
  const [value, setValue, controlled] = createHeldValue<T>(merge(options, { onChange: tell }));
  let staged: Staged<T> | undefined;
  const latest = () => {
    const shown = untrack(value);
    return staged?.over === shown && !untrack(controlled) ? staged.value : shown;
  };
  return {
    value,
    controlled,
    latest,
    ask: (next: T) => {
      if (isGone) {
        const press = pressUnderWay();
        if (press !== undefined && latest() !== next) tell(next);
        return;
      }
      staged = untrack(controlled) ? undefined : { over: untrack(value), value: next };
      setValue(next);
    },
  };
}
