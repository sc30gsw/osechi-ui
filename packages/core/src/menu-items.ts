import { createTypeahead, isTypeaheadKey } from "#/src/headless.ts";
import { holdsAModifier } from "#/src/modifier-keys.ts";
import { isShown, stepOverDisabled } from "#/src/step-over-disabled.ts";

const dropdownMark = "[data-menu-dropdown]";
const itemMark = "[data-menu-item]";
const passedByTheArrows = ":disabled, [disabled]";
const passedByLetters = "[data-disabled]";
const takesText = "input, textarea, select, [contenteditable]:not([contenteditable=false])";

const arrowEntersAt: Readonly<Record<string, number>> = { ArrowDown: 0, ArrowUp: 0 };
const entersAt: Readonly<Record<string, number>> = { ...arrowEntersAt, Home: 0, End: -1 };

function itemsOf(dropdown: HTMLElement): HTMLElement[] {
  return [...dropdown.querySelectorAll<HTMLElement>(itemMark)].filter(
    (item) => item.closest(dropdownMark) === dropdown && isShown(item),
  );
}

function textOf(item: HTMLElement): string {
  const label = item.querySelector("[data-menu-item-label]") ?? item;
  return (label.textContent ?? "").trim();
}

type MenuKeys = {
  readonly onKeyDown: (event: KeyboardEvent & { currentTarget: HTMLElement }) => void;
  readonly forget: () => void;
};

export function createMenuKeys(loop: () => boolean): MenuKeys {
  const typeahead = createTypeahead();
  let typed = "";
  const list = stepOverDisabled({
    items: itemMark,
    itemsOf,
    loop,
    disabled: passedByTheArrows,
    layoutOf: () => ({ vertical: true, rightToLeft: false }),
    claims: () => "everyMove",
  });
  const findByLetters = (event: KeyboardEvent, dropdown: HTMLElement) => {
    if (!isTypeaheadKey(event) || event.key === " ") return;
    if (event.target instanceof Element && event.target.matches(takesText)) return;
    const items = itemsOf(dropdown).filter((item) => !item.matches(passedByLetters));
    typed = (typeahead.active() ? typed : "") + event.key.toLowerCase();
    const isOneLetter = new Set(typed).size === 1;
    const focused = items.findIndex((item) => item === document.activeElement);
    const found = items[typeahead(event.key, items.map(textOf), isOneLetter ? focused : -1)];
    if (found === undefined) return;
    event.preventDefault();
    found.focus();
  };
  return {
    onKeyDown: (event) => {
      if (event.defaultPrevented) return;
      const dropdown = event.currentTarget;
      list.onKeyDown(event);
      findByLetters(event, dropdown);
      if (event.defaultPrevented || holdsAModifier(event)) return;
      const at = (event.target === dropdown ? entersAt : arrowEntersAt)[event.key];
      if (at === undefined) return;
      event.preventDefault();
      itemsOf(dropdown)
        .filter((item) => !item.matches(passedByTheArrows))
        .at(at)
        ?.focus();
    },
    forget: typeahead.reset,
  };
}
