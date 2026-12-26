import {
  createUncontrolled,
  type ReadOnce,
  type UncontrolledOptions,
  type UncontrolledReturn,
} from "@osechi/primitives";
import { flush, untrack } from "solid-js";

type ShownValueOptions<T> = UncontrolledOptions<T> & { readonly finalValue: ReadOnce<T> };

const presses: ReadonlySet<string> = new Set(["click", "keydown", "mousedown", "touchstart"]);

export const isUserPress = () => window.event?.isTrusted === true && presses.has(window.event.type);

export function landUserPress(): void {
  if (isUserPress()) flush();
}

export function createShownValue<T>(options: ShownValueOptions<T>): UncontrolledReturn<T> {
  const [value, setValue, controlled] = createUncontrolled<T>({
    ...options,
    onChange: (next) => {
      if (!untrack(controlled)) landUserPress();
      options.onChange?.(next);
    },
  });
  return [value, setValue, controlled];
}
