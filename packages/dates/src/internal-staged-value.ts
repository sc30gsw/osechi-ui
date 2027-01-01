import { createHeldValue, landUserPress } from "@osechi/core/authoring";
import { onCleanup, untrack } from "solid-js";

type Staged<T> = { readonly over: T; readonly value: T };

type Press = { readonly landsAfterEachStep: () => boolean; beforeTheFirstStepIsTold?: () => void };

const underWay: (Press | undefined)[] = [];

function during(press: Press | undefined, run: () => void): void {
  underWay.push(press);
  try {
    untrack(run);
  } finally {
    underWay.pop();
  }
}

function tellFirst(press: Press): void {
  const tell = press.beforeTheFirstStepIsTold;
  delete press.beforeTheFirstStepIsTold;
  tell?.();
}

export function inOnePress(ask: () => void, options: Partial<Press> = {}): void {
  const press: Press = { landsAfterEachStep: () => true, ...options };
  during(press, ask);
  during(undefined, () => tellFirst(press));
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
      tellFirst(press);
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
        if (latest() !== next) tell(next);
        return;
      }
      staged = untrack(controlled) ? undefined : { over: untrack(value), value: next };
      setValue(next);
    },
  };
}
