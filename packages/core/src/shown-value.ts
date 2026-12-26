import {
  createUncontrolled,
  type ReadOnce,
  type UncontrolledOptions,
  type UncontrolledReturn,
} from "@osechi/primitives";
import { flush, latest, untrack } from "solid-js";

type ShownValueOptions<T> = UncontrolledOptions<T> & { readonly finalValue: ReadOnce<T> };

const presses: ReadonlySet<string> = new Set(["click", "keydown", "mousedown", "touchstart"]);

const isUserPress = () => window.event?.isTrusted === true && presses.has(window.event.type);

export function createShownValue<T>(options: ShownValueOptions<T>): UncontrolledReturn<T> {
  const [value, setValue, controlled] = createUncontrolled<T, [told: boolean]>({
    ...options,
    onChange: (next, told) => {
      if (!told) options.onChange?.(next);
    },
  });
  let requests = 0;
  const setApartFromLoads = (next: T) => {
    const request = ++requests;
    if (!isUserPress() || untrack(controlled)) {
      setValue(next, false);
      return;
    }
    const newest = untrack(() => latest(value));
    if (Object.is(newest, next)) return;
    try {
      options.onChange?.(next);
      flush();
    } finally {
      if (request === requests) setValue(next, true);
    }
  };
  return [value, setApartFromLoads, controlled];
}
