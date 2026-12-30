import type { Accessor } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import type { ComboboxItem } from "#/src/combobox-data.ts";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import { type ComboboxStore, createKept } from "#/src/combobox-store.ts";
import {
  createHeld,
  createSearchText,
  type SearchText,
  type SearchTextOptions,
} from "#/src/create-held.ts";
import { createDropdownStore, type DropdownStoreOptions } from "#/src/dropdown-store.ts";
import type { OptionsLookup } from "#/src/options-filter.ts";

/** @public */
export type MultiSelectStoreOptions<Value extends ComboboxOptionValue = string> =
  DropdownStoreOptions &
    SearchTextOptions & {
      /** The chosen values. While they are given, the app keeps them and `onChange` asks for each change. */
      value?: MaybeAccessor<readonly NoInfer<Value>[] | undefined>;
      /** The values it starts with when no `value` is given. */
      defaultValue?: readonly NoInfer<Value>[];
      /** Called with the new values. */
      onChange?: (value: Value[]) => void;
    };

/** @public */
export type MultiSelectStore<Value extends ComboboxOptionValue = string> = ComboboxStore &
  SearchText & {
    /** The chosen values. */
    readonly value: Accessor<readonly Value[]>;
    /** The same values as they are at the call, before the page has updated and without being tracked. */
    getValue: () => readonly Value[];
    /** Asks for other values and calls `onChange`. Give the `options` of those that `data` does not hold yet, so that their labels show. */
    setValue: (value: readonly Value[], options?: readonly ComboboxItem<Value>[]) => void;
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

  const held = createHeld<readonly Value[]>({
    value: () => access(options.value),
    defaultValue: () => options.defaultValue,
    finalValue: [],
    onChange: (next) => options.onChange?.([...next]),
  });
  const keepSeen = () => {
    for (const each of held.now()) {
      const option = registered.now().get(each);
      if (option !== undefined) seen.set(each, option);
    }
  };

  return {
    ...combobox,
    ...createSearchText(options),
    value: held.shown,
    getValue: held.now,
    setValue: (next, nextOptions = []) => {
      for (const option of nextOptions) seen.set(option.value, option);
      held.ask(next);
      keepSeen();
    },
    valueOptions: () => {
      registered.shown();
      return held.shown().map(optionOf);
    },
    getValueOptions: () => held.now().map(optionOf),
    registerOptions: (next) => {
      keepSeen();
      registered.keep(next);
      keepSeen();
    },
  };
}
