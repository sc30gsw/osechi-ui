import { onCleanup, untrack } from "solid-js";
import { listBeside, listedIn } from "#/src/combobox-listed.ts";
import { type ListedOptions, noOption } from "#/src/combobox-states.ts";
import type { ComboboxStore } from "#/src/combobox-store.ts";

const typedTogetherFor = 500;

const beforeItsFirstLetter = /^[^\p{L}\p{N}]+/u;

function indexOfTyped(
  typed: string,
  from: number,
  { total, isDisabled, textOf }: ListedOptions & { readonly textOf: (index: number) => string },
): number {
  const text = typed.toLowerCase();
  const first = text.charAt(0);
  const isOneLetterAgain = text === first.repeat(text.length);
  const sought = isOneLetterAgain ? first : text;
  const start = isOneLetterAgain ? from + 1 : Math.max(from, 0);
  const startsSo = (index: number) => {
    const label = textOf(index).trim().toLowerCase();
    return label.startsWith(sought) || label.replace(beforeItsFirstLetter, "").startsWith(sought);
  };
  const places = Array.from({ length: total }, (_, step) => (start + step) % total);
  return places.find((index) => !isDisabled(index) && startsSo(index)) ?? noOption;
}

const storesThatRenderPartOfTheirOptions = new WeakSet<ComboboxStore>();

export function rendersPartOfItsOptions(store: ComboboxStore): ComboboxStore {
  storesThatRenderPartOfTheirOptions.add(store);
  return store;
}

function selectTyped(store: ComboboxStore, typed: string): void {
  if (storesThatRenderPartOfTheirOptions.has(store)) return;
  const listed = listedIn(listBeside(untrack(store.target), store.getListId()));
  const index = indexOfTyped(typed, store.getSelectedOptionIndex(), listed);
  if (index !== noOption) store.selectOption(index);
}

export function createTypedSearch(store: ComboboxStore) {
  let typed = "";
  let ending: ReturnType<typeof setTimeout> | undefined;
  let selecting: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => {
    clearTimeout(ending);
    clearTimeout(selecting);
  });
  return {
    isTyping: () => typed !== "",
    type: (letter: string) => {
      typed += letter;
      const text = typed;
      clearTimeout(ending);
      ending = setTimeout(() => {
        typed = "";
      }, typedTogetherFor);
      if (store.isDropdownOpened()) {
        selectTyped(store, text);
        return;
      }
      store.openDropdown("keyboard");
      clearTimeout(selecting);
      selecting = setTimeout(() => selectTyped(store, text));
    },
  };
}
