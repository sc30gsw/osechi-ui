import {
  createUncontrolled,
  type UncontrolledOptions,
  type UncontrolledReturn,
} from "@osechi/primitives";
import { flush, latest, untrack } from "solid-js";

type ShownValueOptions<T> = UncontrolledOptions<T> & { readonly finalValue: T | (() => T) };

const presses: ReadonlySet<string> = new Set(["click", "keydown"]);

const isInAPressOfTheUser = () =>
  window.event?.isTrusted === true && presses.has(window.event.type);

export function createShownValue<T>(options: ShownValueOptions<T>): UncontrolledReturn<T> {
  let told = false;
  const [value, setValue, controlled] = createUncontrolled<T>({
    ...options,
    onChange: (next) => {
      if (!told) options.onChange?.(next);
    },
  });
  const setApartFromItsLoads = (next: T) => {
    if (!isInAPressOfTheUser() || untrack(controlled)) {
      setValue(next);
      return;
    }
    const newest = untrack(() => latest(value));
    if (Object.is(newest, next)) return;
    try {
      options.onChange?.(next);
      flush();
    } finally {
      told = true;
      setValue(next);
      told = false;
    }
  };
  return [value, setApartFromItsLoads, controlled];
}
