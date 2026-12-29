import { createUncontrolled } from "@osechi/primitives";
import { type Accessor, latest } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import { createAskedValue } from "#/src/asked-value.ts";
import type { ComboboxStore } from "#/src/combobox-store.ts";
import { createDropdownStore, type DropdownStoreOptions } from "#/src/dropdown-store.ts";

/** @public */
export type AutocompleteStoreOptions = DropdownStoreOptions & {
  /** The text in the field. While it is given, the app keeps it and `onChange` asks for each change. */
  value?: MaybeAccessor<string | undefined>;
  /** The text the field starts with when no `value` is given. */
  defaultValue?: string;
  /** Called with the new text, typed or the label of the option that was chosen. */
  onChange?: (value: string) => void;
};

/** @public */
export type AutocompleteStore = ComboboxStore & {
  /** The text in the field. */
  readonly value: Accessor<string>;
  /** The same text as it is at the call, before the page has updated and without being tracked. */
  getValue: () => string;
  /** Writes the text, and calls `onChange` when it is another. */
  setValue: (value: string) => void;
};

/**
 * The state of an `Autocomplete`: the text in its field and its dropdown. Give it to `Autocomplete`
 * as `store` to read and change them from outside.
 *
 * ```tsx
 * const city = createAutocomplete({ defaultValue: "To" });
 * return (
 *   <>
 *     <Autocomplete store={city} data={["Tokyo", "Osaka"]} label="City" />
 *     <button onClick={() => city.setValue("Osaka")}>Go to Osaka</button>
 *   </>
 * );
 * ```
 * @public
 */
export function createAutocomplete(options: AutocompleteStoreOptions = {}): AutocompleteStore {
  const dropdown = createDropdownStore(options);
  const [value, askForValue] = createUncontrolled<string>({
    value: () => access(options.value),
    defaultValue: () => options.defaultValue,
    finalValue: "",
    onChange: (next) => options.onChange?.(next),
  });
  const held = createAskedValue(value, askForValue);
  return {
    ...dropdown,
    value: () => latest(value),
    getValue: held.now,
    setValue: (next) => {
      if (next !== held.now()) held.ask(next);
    },
  };
}
