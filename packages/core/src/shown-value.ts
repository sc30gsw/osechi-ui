import { createUncontrolled } from "@osechi/primitives";
import { type Accessor, flush, untrack } from "solid-js";

type ShownValueOptions<T> = {
  readonly value?: Accessor<T | undefined>;
  readonly defaultValue?: T | Accessor<T | undefined>;
  readonly finalValue: T | Accessor<T>;
  readonly onChange?: (value: T) => void;
};

type ShownValue<T> = [
  value: Accessor<T>,
  setValue: (value: T) => void,
  controlled: Accessor<boolean>,
];

const presses = ["click", "keydown", "mousedown", "touchstart"];
const pressesAndFocus = [...presses, "focus", "focusout"];

const isTrusted = (types: readonly string[]) =>
  window.event?.isTrusted === true && types.includes(window.event.type);

export const isUserPress = () => isTrusted(presses);

export function landUserPress(): void {
  if (isTrusted(pressesAndFocus)) flush();
}

export function createShownValue<T>(options: ShownValueOptions<T>): ShownValue<T> {
  const [value, setValue, controlled] = createUncontrolled<T>({
    ...options,
    onChange: (next) => {
      if (!untrack(controlled)) landUserPress();
      options.onChange?.(next);
    },
  });
  return [value, setValue, controlled];
}
