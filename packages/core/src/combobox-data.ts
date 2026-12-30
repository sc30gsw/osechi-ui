import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";

/** @public */
export type ComboboxItem<Value extends ComboboxOptionValue = string> = {
  readonly value: Value;
  readonly label: string;
  readonly disabled?: boolean | undefined;
};

/** @public */
export type ComboboxItemGroup<Item, Group = string> = {
  readonly group: Group;
  readonly items: readonly Item[];
};

type ComboboxEntry<Value extends ComboboxOptionValue> =
  | Value
  | (Omit<ComboboxItem<Value>, "label"> & { readonly label?: string });

/** @public */
export type ComboboxData<Value extends ComboboxOptionValue = string, Group = string> = readonly (
  | ComboboxEntry<Value>
  | ComboboxItemGroup<ComboboxEntry<Value>, Group>
)[];

/** @public */
export type ComboboxParsedItem<Value extends ComboboxOptionValue = string, Group = string> =
  | ComboboxItem<Value>
  | ComboboxItemGroup<ComboboxItem<Value>, Group>;

export type ParsedComboboxGroup = ComboboxItemGroup<ComboboxItem>;

export type ParsedComboboxData<
  Value extends ComboboxOptionValue = string,
  Group = string,
> = readonly ComboboxParsedItem<Value, Group>[];

export function isGroup<Item extends object, Group>(
  entry: Item | ComboboxItemGroup<Item, Group>,
): entry is ComboboxItemGroup<Item, Group> {
  return "group" in entry;
}

function parsedItem<Value extends ComboboxOptionValue>(
  entry: ComboboxEntry<Value>,
): ComboboxItem<Value> {
  if (typeof entry !== "object") return { value: entry, label: String(entry) };
  return { ...entry, label: entry.label ?? String(entry.value) };
}

export function parsedComboboxData<Value extends ComboboxOptionValue = string, Group = string>(
  data: ComboboxData<Value, Group> | null | undefined,
): ParsedComboboxData<Value, Group> {
  return (data ?? []).map((entry) =>
    typeof entry === "object" && "group" in entry
      ? { group: entry.group, items: entry.items.map((item) => parsedItem(item)) }
      : parsedItem(entry),
  );
}
