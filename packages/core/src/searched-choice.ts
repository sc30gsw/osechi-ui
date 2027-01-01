import { createEffect, createMemo } from "solid-js";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import type { SelectStore } from "#/src/create-select.ts";
import { editOf } from "#/src/field-edit.ts";
import { ifLoaded } from "#/src/if-loaded.ts";
import { optionLabelled, type OptionsLookup } from "#/src/options-filter.ts";
import { answerToEdit } from "#/src/select-states.ts";

type SearchedChoice<Value extends ComboboxOptionValue> = {
  readonly store: SelectStore<Value>;
  readonly lookup: () => OptionsLookup<Value>;
  readonly isChoosable?: (value: Value) => boolean;
  readonly of: { readonly searchable: boolean; readonly readOnly: boolean };
};

type Edited = InputEvent & { readonly currentTarget: HTMLInputElement };

export function createSearchedChoice<Value extends ComboboxOptionValue>({
  store,
  lookup,
  isChoosable = () => true,
  of,
}: SearchedChoice<Value>) {
  let isRegistered = false;
  createMemo(() => {
    const first = lookup();
    if (isRegistered) return;
    isRegistered = true;
    store.registerOptions(first);
  });
  createEffect(lookup, (next) => {
    store.registerOptions(next);
  });

  return {
    isEdited: () => of.searchable && store.valueOption()?.label !== store.search(),
    empty: () => {
      store.setValue(null);
      store.resetSearch();
    },
    hearEdit: (event: Edited) => {
      const { value: text } = event.currentTarget;
      const edit = editOf(event, event.currentTarget);
      const named =
        edit === "typed"
          ? undefined
          : optionLabelled(
              new Map([...(ifLoaded(lookup) ?? [])].filter(([key]) => isChoosable(key))),
              text,
            );
      const answer = answerToEdit(edit, {
        searchable: of.searchable,
        readOnly: of.readOnly,
        named: named !== undefined,
      });
      if (answer === "choose" && named !== undefined) {
        if (named.value !== store.getValue()) store.setValue(named.value, named);
        store.resetSearch();
        store.closeDropdown();
      }
      if (answer !== "search") return false;
      store.resetSelectedOption();
      store.setSearch(text);
      store.openDropdown("keyboard");
      return true;
    },
  };
}
