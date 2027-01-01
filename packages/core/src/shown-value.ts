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

const pressedForTheUser = new WeakSet<Event>();
const flushes = new Set<() => unknown>();

const isPressOfTheUser = (event: Event) =>
  (event.isTrusted && presses.has(event.type)) || pressedForTheUser.has(event);

export const isUserPress = () => window.event !== undefined && isPressOfTheUser(window.event);

export function clickForTheUser(element: HTMLElement): void {
  if (!isUserPress()) {
    element.click();
    return;
  }
  const mark = (event: Event) => pressedForTheUser.add(event);
  element.addEventListener("click", mark, { capture: true, once: true });
  element.click();
  element.removeEventListener("click", mark, { capture: true });
}

export const isFlushing = () => flushes.size > 0;

export function whileFlushing<T>(run: () => T): T {
  flushes.add(run);
  try {
    return run();
  } finally {
    flushes.delete(run);
  }
}

export function landUserPress(): void {
  const { event } = window;
  if (isFlushing() || event === undefined || !isPressOfTheUser(event)) return;
  whileFlushing(flush);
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
