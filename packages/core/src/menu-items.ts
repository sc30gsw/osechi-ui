import { createLetterSearch } from "#/src/letter-search.ts";
import { holdsAModifier } from "#/src/modifier-keys.ts";
import { isShown, stepOverDisabled } from "#/src/step-over-disabled.ts";

const dropdownMark = "[data-menu-dropdown]";
const itemMark = "[data-menu-item]";
const passedByTheArrows = ":disabled, [disabled]";
const passedByLetters = "[data-disabled]";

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

export function endItemOf(dropdown: HTMLElement, end: "first" | "last"): HTMLElement | undefined {
  return itemsOf(dropdown)
    .filter((item) => !item.matches(passedByLetters))
    .at(end === "first" ? 0 : -1);
}

type MenuKeys = {
  readonly onKeyDown: (event: KeyboardEvent & { currentTarget: HTMLElement }) => void;
  readonly forget: () => void;
};

export function createMenuKeys(loop: () => boolean): MenuKeys {
  const letters = createLetterSearch();
  const list = stepOverDisabled({
    items: itemMark,
    itemsOf,
    loop,
    disabled: passedByTheArrows,
    layoutOf: () => ({ vertical: true, rightToLeft: false }),
    claims: () => "everyMove",
  });
  const findByLetters = (event: KeyboardEvent, dropdown: HTMLElement) => {
    const items = itemsOf(dropdown).filter((item) => !item.matches(passedByLetters));
    const found = letters.find(event, items, textOf);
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
    forget: letters.forget,
  };
}
