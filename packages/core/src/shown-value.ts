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

const presses: ReadonlySet<string> = new Set(["click", "keydown", "mousedown", "touchstart"]);

export const isUserPress = () => window.event?.isTrusted === true && presses.has(window.event.type);

export function landUserPress(): void {
  if (isUserPress()) flush();
}

export function landUserFocus(): void {
  if (window.event?.isTrusted === true && ["focus", "focusout"].includes(window.event.type)) {
    flush();
  }
}

export function createHeldValue<T>(options: ShownValueOptions<T>): ShownValue<T> {
  return createUncontrolled<T>(options);
}

export function createShownValue<T>(options: ShownValueOptions<T>): ShownValue<T> {
  const [value, setValue, controlled] = createHeldValue<T>({
    ...options,
    onChange: (next) => {
      if (!untrack(controlled)) landUserPress();
      options.onChange?.(next);
    },
  });
  return [value, setValue, controlled];
}
