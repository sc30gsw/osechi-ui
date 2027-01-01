import { createUncontrolled } from "@osechi/primitives";
import { isServer } from "@solidjs/web";
import { type Accessor, createEffect, createMemo, createSignal, latest, untrack } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import { createAskedValue } from "#/src/asked-value.ts";
import type { ComboboxItem } from "#/src/combobox-data.ts";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import { type ComboboxStore, createKept } from "#/src/combobox-store.ts";
import { createDropdownStore, type DropdownStoreOptions } from "#/src/dropdown-store.ts";
import type { OptionsLookup } from "#/src/options-filter.ts";
import {
  type ChosenOption,
  type SelectText,
  shownText,
  textOnceChosen,
  textToTell,
} from "#/src/select-states.ts";

/** @public */
export type SelectStoreOptions<Value extends ComboboxOptionValue = string> =
  DropdownStoreOptions & {
    /** The value of the chosen option, `null` for none. While it is given, the app keeps it and `onChange` asks for each change. */
    value?: MaybeAccessor<NoInfer<Value> | null | undefined>;
    /** The value it starts with when no `value` is given. */
    defaultValue?: NoInfer<Value> | null;
    /** Called with the new value and its option, both `null` when nothing is chosen any more. */
    onChange?: (value: Value | null, option: ComboboxItem<Value> | null) => void;
    /** The text in the field. While it is given, the app keeps it and `onSearchChange` asks for each change. */
    searchValue?: MaybeAccessor<string | undefined>;
    /** The text the field starts with when no `searchValue` is given, until the user leaves the field or chooses. */
    defaultSearchValue?: string;
    /** Called with the text of the field each time it changes: what the user types, or the label of the value, empty for none. Also called for a label shown from the start. */
    onSearchChange?: (value: string) => void;
  };

/** @public */
export type SelectStore<Value extends ComboboxOptionValue = string> = ComboboxStore & {
  /** The value of the chosen option, `null` for none. */
  readonly value: Accessor<Value | null>;
  /** The same value as it is at the call, before the page has updated and without being tracked. */
  getValue: () => Value | null;
  /** Asks for a value, `null` for none, and calls `onChange` when it is another. Give its `option` when `data` does not hold it yet, so that its label shows. */
  setValue: (value: Value | null, option?: ComboboxItem<Value>) => void;
  /** The text in the field: what the user types, or else the label of the value. */
  readonly search: Accessor<string>;
  /** The same text as it is at the call, before the page has updated and without being tracked. */
  getSearch: () => string;
  /** Writes the text in the field, as typing does, and calls `onSearchChange`. The label of the value takes its place when the user leaves the field or chooses. */
  setSearch: (search: string) => void;
  /** Drops the text that was typed, so that the label of the value shows. */
  resetSearch: () => void;
  /** The option of the value, `undefined` for none. It stays known after it leaves `data`, and before a `Select` has the store only an option given to `setValue` is known. */
  readonly valueOption: Accessor<ComboboxItem<Value> | undefined>;
  /** The same option as it is at the call, before the page has updated and without being tracked. */
  getValueOption: () => ComboboxItem<Value> | undefined;
  /** Tells the store the options by their value. `Select` calls it each time its `data` changes. */
  registerOptions: (options: ReadonlyMap<Value, ComboboxItem<Value>>) => void;
};

/**
 * The state of a `Select`: its value, the text in its field and its dropdown. Give it to `Select`
 * as `store` to read and change them from outside. The values are strings unless you name their
 * type: `createSelect<number>()`.
 *
 * ```tsx
 * const city = createSelect({ defaultValue: "Tokyo" });
 * return (
 *   <>
 *     <Select store={city} data={["Tokyo", "Osaka"]} label="City" />
 *     <button onClick={() => city.setValue("Osaka")}>Go to Osaka</button>
 *   </>
 * );
 * ```
 * @public
 */
export function createSelect<Value extends ComboboxOptionValue = string>(
  options: SelectStoreOptions<Value> = {},
): SelectStore<Value> {
  return createSelectStore(options, { keepsTypedWhileOpen: false });
}

export function createSelectStore<Value extends ComboboxOptionValue>(
  options: SelectStoreOptions<Value>,
  { keepsTypedWhileOpen }: { readonly keepsTypedWhileOpen: boolean },
): SelectStore<Value> {
  const combobox = createDropdownStore(options);

  const registered = createKept<OptionsLookup<Value>>(new Map());
  const seen = new Map<Value, ComboboxItem<Value>>();
  const optionOf = (value: Value | null) =>
    value === null ? undefined : (registered.now().get(value) ?? seen.get(value));
  const [value, askForValue] = createUncontrolled<Value | null>({
    value: () => access(options.value),
    defaultValue: () => options.defaultValue,
    finalValue: null,
    onChange: (next) => options.onChange?.(next, optionOf(next) ?? null),
  });
  const heldValue = createAskedValue(value, askForValue);
  const shownValue = () => latest(value);
  const valueOption = () => {
    registered.shown();
    return optionOf(shownValue());
  };
  const keepSeen = () => {
    const option = optionOf(heldValue.now());
    if (option !== undefined) seen.set(option.value, option);
  };

  const chosen = (): ChosenOption => ({ value: value(), label: valueOption()?.label });
  const [text, setText] = createSignal<SelectText>((before?: SelectText) =>
    textOnceChosen(
      before ?? {
        typed: untrack(() => options.defaultSearchValue),
        ...untrack(chosen),
      },
      chosen(),
      keepsTypedWhileOpen && untrack(() => latest(combobox.dropdownOpened)),
    ),
  );
  const givenSearch = () => access(options.searchValue);
  const searchNow = () =>
    givenSearch() ?? shownText({ ...latest(text), label: valueOption()?.label });
  const searchOnceChanged = createMemo(searchNow, { lazy: true });
  const search = isServer ? searchNow : searchOnceChanged;
  const writeText = (typed: string | undefined) => {
    setText({ typed, ...untrack(() => latest(chosen)) });
  };
  const heldSearch = createAskedValue(search, (typed) => {
    writeText(typed);
    options.onSearchChange?.(typed);
  });

  let told: string | undefined;
  createEffect(text, (now) => {
    const isFirst = told === undefined;
    const shown = untrack(() => latest(givenSearch)) ?? told ?? now.typed ?? "";
    told = shownText(now);
    if (isFirst && now.label === undefined) return;
    const wanted = textToTell(now, shown);
    if (wanted !== undefined) untrack(() => options.onSearchChange?.(wanted));
  });

  return {
    ...combobox,
    value: shownValue,
    getValue: heldValue.now,
    setValue: (next, option) => {
      if (next !== null && option !== undefined) seen.set(next, option);
      heldValue.ask(next);
    },
    search: () => latest(search),
    getSearch: heldSearch.now,
    setSearch: (next) => {
      if (next !== heldSearch.now()) heldSearch.ask(next);
    },
    resetSearch: () => writeText(undefined),
    valueOption,
    getValueOption: () => optionOf(heldValue.now()),
    registerOptions: (next) => {
      keepSeen();
      registered.keep(next);
      keepSeen();
    },
  };
}
