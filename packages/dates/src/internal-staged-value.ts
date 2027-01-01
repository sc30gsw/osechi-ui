import { createHeldValue, landUserPress } from "@osechi/core/authoring";
import { untrack } from "solid-js";

type Staged<T> = { readonly over: T; readonly value: T };
type Ask<T> = (next: T) => void;

const asksOfAPress = new WeakMap<object, unknown>();

export function withPress<T>(ask: (next: T, isPress: boolean) => void): Ask<T> {
  const asked: Ask<T> = (next) => ask(next, false);
  const pressed: Ask<T> = (next) => ask(next, true);
  asksOfAPress.set(asked, pressed);
  return asked;
}

export function asPress<T>(ask: Ask<T>, isPress = true): Ask<T> {
  return (isPress ? (asksOfAPress.get(ask) as Ask<T> | undefined) : undefined) ?? ask;
}

export function createStagedValue<T>(options: Parameters<typeof createHeldValue<T>>[0]) {
  let isPressed = false;
  const [value, setValue, controlled] = createHeldValue<T>({
    ...options,
    onChange: (next) => {
      if (isPressed && !untrack(controlled)) {
        isPressed = false;
        landUserPress();
      }
      options.onChange?.(next);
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
    ask: withPress<T>((next, isPress) => {
      staged = untrack(controlled) ? undefined : { over: untrack(value), value: next };
      isPressed = isPress;
      setValue(next);
      isPressed = false;
    }),
  };
}
