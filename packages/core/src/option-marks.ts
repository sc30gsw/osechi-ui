import { createEffect, untrack } from "solid-js";
import { noOption } from "#/src/combobox-states.ts";
import type { ComboboxStore } from "#/src/combobox-store.ts";

type OptionMarks = {
  readonly store: ComboboxStore;
  readonly selectsFirstOnOpen: () => boolean | undefined;
  readonly isSearching: () => boolean;
};

export function createMarkOnOpening({ store, selectsFirstOnOpen, isSearching }: OptionMarks): void {
  createEffect(store.dropdownOpened, (opened) => {
    if (!opened) {
      const resetting = setTimeout(() => store.resetSelectedOption());
      return () => clearTimeout(resetting);
    }
    if (!untrack(selectsFirstOnOpen)) {
      if (untrack(isSearching)) return undefined;
      store.updateSelectedOptionIndex("active", { scrollIntoView: true, skipIfPending: true });
      return undefined;
    }
    const selecting = setTimeout(() => {
      const selected = store.getSelectedOptionId();
      if (selected === null) store.selectFirstOption();
    });
    return () => clearTimeout(selecting);
  });
}

export function createMarkOnceChanged(
  options: () => unknown,
  { store, isSearching }: Pick<OptionMarks, "store" | "isSearching">,
): void {
  createEffect(
    options,
    () => {
      if (!store.isDropdownOpened() || store.getSelectedOptionIndex() === noOption) return;
      const marked = store.getSelectedOptionId();
      if (marked !== null) store.updateSelectedOptionIndex("selected");
      else if (untrack(isSearching)) store.resetSelectedOption();
      else store.updateSelectedOptionIndex("active", { skipIfPending: true });
    },
    { defer: true },
  );
}
