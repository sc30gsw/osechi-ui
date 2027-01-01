import { createHeldValue, landUserPress } from "@osechi/core/authoring";
import { onCleanup, untrack } from "solid-js";

type Staged<T> = { readonly over: T; readonly value: T };

type Press = {
  readonly landsAfterEachStep: () => boolean;
  readonly beforeTheFirstStepIsTold: () => void;
};

const underWay: (Press | undefined)[] = [];

function during(press: Press | undefined, run: () => void): void {
  underWay.push(press);
  try {
    untrack(run);
  } finally {
    underWay.pop();
  }
}

export function inOnePress(ask: () => void, options: Partial<Press> = {}): void {
  let isFirst = true;
  const beforeTheFirstStepIsTold = () => {
    if (isFirst) options.beforeTheFirstStepIsTold?.();
    isFirst = false;
  };
  during({ landsAfterEachStep: () => true, ...options, beforeTheFirstStepIsTold }, ask);
  during(undefined, beforeTheFirstStepIsTold);
}

export function createStagedValue<T>(options: Parameters<typeof createHeldValue<T>>[0]) {
  let changes = 0;
  let isGone = false;
  onCleanup(() => {
    isGone = true;
  });
  const tell = (next: T) => {
    changes += 1;
    const change = changes;
    const press = underWay.at(-1);
    if (press === undefined) {
      options.onChange?.(next);
      return;
    }
    during(undefined, () => {
      if (!controlled()) landUserPress();
      press.beforeTheFirstStepIsTold();
      if (change === changes) options.onChange?.(next);
      if (press.landsAfterEachStep()) landUserPress();
    });
  };
  const [value, setValue, controlled] = createHeldValue<T>({ ...options, onChange: tell });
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
        if (underWay.at(-1) !== undefined && latest() !== next) tell(next);
        return;
      }
      staged = untrack(controlled) ? undefined : { over: untrack(value), value: next };
      setValue(next);
    },
  };
}
