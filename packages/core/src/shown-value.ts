import { createUncontrolled, type UncontrolledOptions } from "@osechi/primitives";
import { type Accessor, latest } from "solid-js";

type ShownValueOptions<T> = UncontrolledOptions<T> & { readonly finalValue: T | Accessor<T> };

type ShownValue<T> = [value: Accessor<T>, setValue: (value: T) => void, onceLoaded: Accessor<T>];

export function createShownValue<T>(options: ShownValueOptions<T>): ShownValue<T> {
  const [onceLoaded, setValue] = createUncontrolled<T>(options);
  return [() => latest(onceLoaded), setValue, onceLoaded];
}
