import { createTypeahead, isTypeaheadKey } from "#/src/headless.ts";

const takesText = "input, textarea, select, [contenteditable]:not([contenteditable=false])";

export const isTextField = (target: EventTarget | null): boolean =>
  target instanceof Element && target.matches(takesText);

export const textWithin = (element: HTMLElement): string => (element.textContent ?? "").trim();

export type LetterSearch = {
  readonly find: (
    event: KeyboardEvent,
    items: readonly HTMLElement[],
    textOf: (item: HTMLElement) => string,
  ) => HTMLElement | undefined;
  readonly forget: () => void;
};

export function createLetterSearch(): LetterSearch {
  const typeahead = createTypeahead();
  let typed = "";
  return {
    find: (event, items, textOf) => {
      if (!isTypeaheadKey(event) || event.key === " " || isTextField(event.target))
        return undefined;
      typed = (typeahead.active() ? typed : "") + event.key.toLowerCase();
      const isOneLetter = new Set(typed).size === 1;
      const focused = items.findIndex((item) => item === document.activeElement);
      return items[typeahead(event.key, items.map(textOf), isOneLetter ? focused : -1)];
    },
    forget: typeahead.reset,
  };
}
