import {
  type ComboboxItem,
  type ComboboxParsedItem,
  isGroup,
  type ParsedComboboxData,
} from "#/src/combobox-data.ts";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";

/** @public */
export type OptionsFilterInput<Value extends ComboboxOptionValue = string, Group = string> = {
  /** The options and groups to filter, each with a label. Those the field leaves out, such as the chosen ones, are not among them. */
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

export const plainText = (text: string) => text.trim().toLowerCase();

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

export function withoutPicked<Value extends ComboboxOptionValue, Group>(
  options: ParsedComboboxData<Value, Group>,
  picked: readonly Value[],
): ParsedComboboxData<Value, Group> {
  const chosen = new Set(picked);
  const left = (items: readonly ComboboxItem<Value>[]) =>
    items.filter(({ value }) => !chosen.has(value));
  return options.flatMap((entry): readonly ComboboxParsedItem<Value, Group>[] =>
    isGroup(entry) ? [{ group: entry.group, items: left(entry.items) }] : left([entry]),
  );
}

export function assertDistinctValues<Value extends ComboboxOptionValue, Group>(
  data: ParsedComboboxData<Value, Group>,
): void {
  const seen = new Set<Value>();
  for (const { value } of itemsOf(data)) {
    if (value === undefined) {
      throw new Error("An option of `data` has no `value`. Give each option a value of its own.");
    }
    if (seen.has(value)) {
      throw new Error(
        `Two options of \`data\` have the value ${JSON.stringify(String(value))}. Give each option a value of its own.`,
      );
    }
    seen.add(value);
  }
}

export function lookupOf<Value extends ComboboxOptionValue, Group>(
  data: ParsedComboboxData<Value, Group>,
): OptionsLookup<Value> {
  assertDistinctValues(data);
  return new Map(itemsOf(data).map((item) => [item.value, item]));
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
