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

type Press = {
  readonly tellAStep: (isHeldByTheApp: () => boolean, tell: () => void) => void;
};

const pressesUnderWay: (Press | undefined)[] = [];

export const pressUnderWay = () => pressesUnderWay.at(-1);

function during(press: Press | undefined, run: () => void): void {
  pressesUnderWay.push(press);
  try {
    untrack(run);
  } finally {
    pressesUnderWay.pop();
  }
}

export function inOnePress(
  ask: () => void,
  options: {
    readonly landsAfterEachStep?: () => boolean;
    readonly beforeTheFirstStepIsTold?: () => void;
  } = {},
): void {
  let isFirst = true;
  const tellBeforeTheFirst = () => {
    if (isFirst) options.beforeTheFirstStepIsTold?.();
    isFirst = false;
  };
  const tellAStep: Press["tellAStep"] = (isHeldByTheApp, tell) =>
    during(undefined, () => {
      if (!isHeldByTheApp()) landUserPress();
      tellBeforeTheFirst();
      tell();
      if (options.landsAfterEachStep?.() ?? true) landUserPress();
    });
  during({ tellAStep }, ask);
  during(undefined, tellBeforeTheFirst);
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
