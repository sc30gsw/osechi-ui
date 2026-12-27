import { isRTL } from "#/src/headless.ts";
import { stepPastDisabled } from "#/src/roving-step.ts";

const tabsDisabled = ':disabled, [aria-disabled="true"]';
const orientation = "data-orientation";
const vertical = "vertical";

export type SteppedList<Value> = {
  onKeyDown: (event: KeyboardEvent & { currentTarget: HTMLElement }) => void;
  item: (value: () => Value) => (element: Element) => void;
};

type ListLayout = { vertical: boolean; rightToLeft: boolean };

function layoutByOrientation(container: HTMLElement): ListLayout {
  const isVertical = container.getAttribute(orientation) === vertical;
  return { vertical: isVertical, rightToLeft: !isVertical && isRTL(container) };
}

export function isShown(item: HTMLElement): boolean {
  return (
    item.closest("[inert]") === null &&
    (item.checkVisibility?.({ visibilityProperty: true }) ?? item.closest("[hidden]") === null)
  );
}

export function stepOverDisabled<Value>(options: {
  items: string;
  loop: () => boolean;
  activate?: (value: Value, event: KeyboardEvent, focusStays: boolean, item: HTMLElement) => void;
  claims?: (items: readonly HTMLElement[]) => "exceptPlainMoves" | "everyMove";
  disabled?: string;
  itemsOf?: (currentTarget: HTMLElement) => HTMLElement[];
  layoutOf?: (container: HTMLElement) => ListLayout;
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
      : [...container.querySelectorAll<HTMLElement>(options.items)].filter(
          (item) => item === event.target || isShown(item),
        );
    const fromControl = items.indexOf(container);
    const from =
      fromControl !== -1 ? fromControl : items.findIndex((item) => item === event.target);
    if (from === -1) return;
    const disabled = items.map((item) => item.matches(options.disabled ?? tabsDisabled));
    const step = stepPastDisabled(
      disabled,
      from,
      event.key,
      { ...(options.layoutOf ?? layoutByOrientation)(container), loop: options.loop() },
      options.claims?.(items) ?? "exceptPlainMoves",
    );
    if (!step.handled) return;
    event.preventDefault();
    const next = items[step.to];
    if (options.activate === undefined) {
      next?.focus();
      return;
    }
    if (next === undefined) return;
    if (disabled[step.to] === true) return;
    const focusStays = step.to === from;
    if (!focusStays) next.focus();
    const value = valueOf.get(next);
    if (value !== undefined) options.activate(value(), event, focusStays, next);
  };
  return {
    onKeyDown,
    item: (value) => (element) => valueOf.set(element, value),
  };
}
