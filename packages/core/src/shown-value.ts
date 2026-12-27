import { createUncontrolled } from "@osechi/primitives";
import { isServer } from "@solidjs/web";
import { type Accessor, flush, getOwner, untrack } from "solid-js";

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
  setValueInEffect: (value: T) => void,
];

const presses: ReadonlySet<string> = new Set(["click", "keydown", "mousedown", "touchstart"]);

export const isUserPress = () =>
  isServer ? false : window.event?.isTrusted === true && presses.has(window.event.type);

export function landUserPress(): void {
  const owner = getOwner();
  if (owner === null && isUserPress()) flush();
}

export function createShownValue<T>(options: ShownValueOptions<T>): ShownValue<T> {
  let inEffect = false;
  const [value, setValue, controlled] = createUncontrolled<T>({
    ...options,
    onChange: (next) => {
      if (!inEffect && !untrack(controlled)) landUserPress();
      options.onChange?.(next);
    },
  });
  const setValueInEffect = (next: T) => {
    inEffect = true;
    try {
      setValue(next);
    } finally {
      inEffect = false;
    }
  };
  return [value, setValue, controlled, setValueInEffect];
}
