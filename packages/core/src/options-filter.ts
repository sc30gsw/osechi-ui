import {
  type ComboboxItem,
  type ComboboxParsedItem,
  isGroup,
  type ParsedComboboxData,
} from "#/src/combobox-data.ts";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";

/** @public */
export type OptionsFilterInput<Value extends ComboboxOptionValue = string, Group = string> = {
  /** Every option and group of the data, each with a label. */
  readonly options: readonly ComboboxParsedItem<Value, Group>[];
  /** The text to look for, empty while all options are shown. */
  readonly search: string;
  /** The `limit` of the field, `Infinity` for none. Nothing cuts the result to it. */
  readonly limit: number;
};

/** @public */
export type OptionsFilter<Value extends ComboboxOptionValue = string, Group = string> = (
  input: OptionsFilterInput<Value, Group>,
) => readonly ComboboxParsedItem<Value, Group>[];

export type OptionsLookup<Value extends ComboboxOptionValue> = ReadonlyMap<
  Value,
  ComboboxItem<Value>
>;

const plainText = (text: string) => text.trim().toLowerCase();

export function itemsOf<Value extends ComboboxOptionValue, Group>(
  data: ParsedComboboxData<Value, Group>,
): readonly ComboboxItem<Value>[] {
  return data.flatMap((entry) => (isGroup(entry) ? entry.items : [entry]));
}

export function filteredByLabel<Value extends ComboboxOptionValue, Group>({
  options,
  search,
  limit,
}: OptionsFilterInput<Value, Group>): ParsedComboboxData<Value, Group> {
  const sought = plainText(search);
  let room = limit;
  const kept = (items: readonly ComboboxItem<Value>[]) => {
    const found = items
      .filter(({ label }) => label.toLowerCase().includes(sought))
      .slice(0, Math.max(0, room));
    room -= found.length;
    return found;
  };
  return options.flatMap((entry): readonly ComboboxParsedItem<Value, Group>[] => {
    if (!isGroup(entry)) return kept([entry]);
    const items = kept(entry.items);
    return items.length === 0 ? [] : [{ group: entry.group, items }];
  });
}

export function lookupOf<Value extends ComboboxOptionValue, Group>(
  data: ParsedComboboxData<Value, Group>,
): OptionsLookup<Value> {
  const lookup = new Map<Value, ComboboxItem<Value>>();
  for (const item of itemsOf(data)) {
    if (item.value === undefined) {
      throw new Error("An option of `data` has no `value`. Give each option a value of its own.");
    }
    if (lookup.has(item.value)) {
      throw new Error(
        `Two options of \`data\` have the value ${JSON.stringify(String(item.value))}. Give each option a value of its own.`,
      );
    }
    lookup.set(item.value, item);
  }
  return lookup;
}

export function withDistinctValues<Value extends ComboboxOptionValue, Group>(
  data: ParsedComboboxData<Value, Group>,
): ParsedComboboxData<Value, Group> {
  lookupOf(data);
  return data;
}

export function optionLabelled<Value extends ComboboxOptionValue>(
  lookup: OptionsLookup<Value>,
  text: string,
): ComboboxItem<Value> | undefined {
  const sought = plainText(text);
  if (sought === "") return undefined;
  const found = [...lookup.values()].filter(
    ({ label, disabled }) => !disabled && plainText(label) === sought,
  );
  return found.length === 1 ? found[0] : undefined;
}
