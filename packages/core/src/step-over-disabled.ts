import { isRTL } from "#/src/headless.ts";
import { stepPastDisabled } from "#/src/roving-step.ts";

const tabsDisabled = ':disabled, [aria-disabled="true"]';
const orientation = "data-orientation";
const vertical = "vertical";

export type SteppedList<Value> = {
  onKeyDown: (event: KeyboardEvent & { currentTarget: HTMLElement }) => void;
  item: (value: () => Value) => (element: Element) => void;
};

export function stepOverDisabled<Value>(options: {
  items: string;
  loop: () => boolean;
  activate?: (value: Value, event: KeyboardEvent) => void;
  claims?: "disabledTarget" | "everyMove";
  disabled?: string;
  itemsOf?: (currentTarget: HTMLElement) => HTMLElement[];
  layoutOf?: (container: HTMLElement) => { vertical: boolean; rightToLeft: boolean };
  leavePrevented?: boolean;
}): SteppedList<Value> {
  const valueOf = new WeakMap<Element, () => Value>();
  const onKeyDown = (event: KeyboardEvent & { currentTarget: HTMLElement }) => {
    if (
      ((options.leavePrevented ?? true) && event.defaultPrevented) ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return;
    }
    const container = event.currentTarget;
    const items = options.itemsOf
      ? options.itemsOf(container)
      : [...container.querySelectorAll<HTMLElement>(options.items)];
    const fromControl = items.indexOf(container);
    const from =
      fromControl !== -1 ? fromControl : items.findIndex((item) => item === event.target);
    if (from === -1) return;
    const layout =
      options.layoutOf === undefined
        ? {
            vertical: container.getAttribute(orientation) === vertical,
            rightToLeft: container.getAttribute(orientation) !== vertical && isRTL(container),
          }
        : options.layoutOf(container);
    const step = stepPastDisabled(
      items.map((item) => item.matches(options.disabled ?? tabsDisabled)),
      from,
      event.key,
      { ...layout, loop: options.loop() },
      options.claims ?? "disabledTarget",
    );
    if (!step.handled) return;
    event.preventDefault();
    const next = items[step.to];
    if (options.activate === undefined) {
      next?.focus();
      return;
    }
    if (step.to === from || next === undefined) return;
    next.focus();
    const value = valueOf.get(next);
    if (value !== undefined) options.activate(value(), event);
  };
  return {
    onKeyDown,
    item: (value) => (element) => valueOf.set(element, value),
  };
}
