import { createUncontrolled } from "@osechi/primitives";
import { type Accessor, latest } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import { createAskedValue } from "#/src/asked-value.ts";
import type { ComboboxItem } from "#/src/combobox-data.ts";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import { type ComboboxStore, createKept } from "#/src/combobox-store.ts";
import { createDropdownStore, type DropdownStoreOptions } from "#/src/dropdown-store.ts";
import type { OptionsLookup } from "#/src/options-filter.ts";

/** @public */
export type MultiSelectStoreOptions<Value extends ComboboxOptionValue = string> =
  DropdownStoreOptions & {
    /** The chosen values. While they are given, the app keeps them and `onChange` asks for each change. */
    value?: MaybeAccessor<readonly NoInfer<Value>[] | undefined>;
    /** The values it starts with when no `value` is given. */
    defaultValue?: readonly NoInfer<Value>[];
    /** Called with the new values. */
    onChange?: (value: Value[]) => void;
    /** The text in the field. While it is given, the app keeps it and `onSearchChange` asks for each change. */
    searchValue?: MaybeAccessor<string | undefined>;
    /** The text the field starts with when no `searchValue` is given. */
    defaultSearchValue?: string;
    /** Called with the text of the field each time it changes. */
    onSearchChange?: (value: string) => void;
  };

/** @public */
export type MultiSelectStore<Value extends ComboboxOptionValue = string> = ComboboxStore & {
  /** The chosen values. */
  readonly value: Accessor<readonly Value[]>;
  /** The same values as they are at the call, before the page has updated and without being tracked. */
  getValue: () => readonly Value[];
  /** Asks for other values and calls `onChange`. Give the `options` of those that `data` does not hold yet, so that their labels show. */
  setValue: (value: readonly Value[], options?: readonly ComboboxItem<Value>[]) => void;
  /** The text in the field. */
  readonly search: Accessor<string>;
  /** The same text as it is at the call, before the page has updated and without being tracked. */
  getSearch: () => string;
  /** Writes the text in the field, as typing does, and calls `onSearchChange` when it is another. */
  setSearch: (search: string) => void;
  /** The option of each chosen value, in their order. It stays known after it leaves `data`; a value with no known option has its own text as its label. */
  readonly valueOptions: Accessor<readonly ComboboxItem<Value>[]>;
  /** The same options as they are at the call, before the page has updated and without being tracked. */
  getValueOptions: () => readonly ComboboxItem<Value>[];
  /** Tells the store the options by their value. `MultiSelect` calls it each time its `data` changes. */
  registerOptions: (options: ReadonlyMap<Value, ComboboxItem<Value>>) => void;
};

/**
 * The state of a `MultiSelect`: its values, the text in its field and its dropdown. Give it to
 * `MultiSelect` as `store` to read and change them from outside. The values are strings unless you
 * name their type: `createMultiSelect<number>()`.
 *
 * ```tsx
 * const cities = createMultiSelect({ defaultValue: ["Tokyo"] });
 * return (
 *   <>
 *     <MultiSelect store={cities} data={["Tokyo", "Osaka"]} label="Cities" />
 *     <button onClick={() => cities.setValue([])}>Start again</button>
 *   </>
 * );
 * ```
 * @public
 */
export function createMultiSelect<Value extends ComboboxOptionValue = string>(
  options: MultiSelectStoreOptions<Value> = {},
): MultiSelectStore<Value> {
  const combobox = createDropdownStore(options);

  const registered = createKept<OptionsLookup<Value>>(new Map());
  const seen = new Map<Value, ComboboxItem<Value>>();
  const optionOf = (value: Value): ComboboxItem<Value> =>
    registered.now().get(value) ?? seen.get(value) ?? { value, label: String(value) };

  const [value, askForValue] = createUncontrolled<readonly Value[]>({
    value: () => access(options.value),
    defaultValue: () => options.defaultValue,
    finalValue: [],
    onChange: (next) => options.onChange?.([...next]),
  });
  const heldValue = createAskedValue(value, askForValue);
  const [search, askForSearch] = createUncontrolled<string>({
    value: () => access(options.searchValue),
    defaultValue: () => options.defaultSearchValue,
    finalValue: "",
    onChange: (next) => options.onSearchChange?.(next),
  });
  const heldSearch = createAskedValue(search, askForSearch);
  const keepSeen = () => {
    for (const each of heldValue.now()) {
      const option = registered.now().get(each);
      if (option !== undefined) seen.set(each, option);
    }
  };

  return {
    ...combobox,
    value: () => latest(value),
    getValue: heldValue.now,
    setValue: (next, nextOptions = []) => {
      for (const option of nextOptions) seen.set(option.value, option);
      heldValue.ask(next);
      keepSeen();
    },
    search: () => latest(search),
    getSearch: heldSearch.now,
    setSearch: (next) => {
      if (next !== heldSearch.now()) heldSearch.ask(next);
    },
    valueOptions: () => {
      registered.shown();
      return latest(value).map(optionOf);
    },
    getValueOptions: () => heldValue.now().map(optionOf),
    registerOptions: (next) => {
      keepSeen();
      registered.keep(next);
      keepSeen();
    },
  };
}
