import { createHeldValue, landUserPress } from "@osechi/core/authoring";
import { untrack } from "solid-js";

type Staged<T> = { readonly over: T; readonly value: T };

const pressesUnderWay: (() => void)[][] = [];

export function inOnePress(ask: () => void, lands: () => boolean = () => true): void {
  if (pressesUnderWay.length > 0) {
    untrack(ask);
    return;
  }
  landUserPress();
  const tellings: (() => void)[] = [];
  pressesUnderWay.push(tellings);
  try {
    untrack(ask);
  } finally {
    pressesUnderWay.pop();
  }
  if (untrack(lands)) landUserPress();
  for (const tell of tellings) tell();
}

export function createStagedValue<T>(options: Parameters<typeof createHeldValue<T>>[0]) {
  let changes = 0;
  const [value, setValue, controlled] = createHeldValue<T>({
    ...options,
    onChange: (next) => {
      changes += 1;
      const change = changes;
      const tell = () => {
        if (change === changes) options.onChange?.(next);
      };
      const tellings = pressesUnderWay.at(-1);
      if (tellings) tellings.push(tell);
      else tell();
    },
  });
  let staged: Staged<T> | undefined;
  return {
    value,
    controlled,
    latest: () => {
      const shown = untrack(value);
      return staged?.over === shown && !untrack(controlled) ? staged.value : shown;
    },
    ask: (next: T) => {
      staged = untrack(controlled) ? undefined : { over: untrack(value), value: next };
      setValue(next);
    },
  };
}
