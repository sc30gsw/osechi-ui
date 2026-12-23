export type ComboboxValue = string | number | bigint | boolean;

export type ComboboxItem<Value extends ComboboxValue = string> = {
  readonly value: Value;
  readonly label: string;
  readonly disabled?: boolean | undefined;
};

type ComboboxGroup<Item> = {
  readonly group: string;
  readonly items: readonly Item[];
};

type ComboboxEntry<Value extends ComboboxValue> =
  | Value
  | (Omit<ComboboxItem<Value>, "label"> & { readonly label?: string });

export type ComboboxData<Value extends ComboboxValue = string> = readonly (
  | ComboboxEntry<Value>
  | ComboboxGroup<ComboboxEntry<Value>>
)[];

export type ParsedComboboxGroup<Value extends ComboboxValue = string> = ComboboxGroup<
  ComboboxItem<Value>
>;

export type ParsedComboboxData<Value extends ComboboxValue = string> = readonly (
  | ComboboxItem<Value>
  | ParsedComboboxGroup<Value>
)[];

function parsedItem<Value extends ComboboxValue>(entry: ComboboxEntry<Value>): ComboboxItem<Value> {
  if (typeof entry !== "object") return { value: entry, label: String(entry) };
  return { ...entry, label: entry.label ?? String(entry.value) };
}

export function parsedComboboxData<Value extends ComboboxValue = string>(
  data: ComboboxData<Value> | null | undefined,
): ParsedComboboxData<Value> {
  return (data ?? []).map((entry) =>
    typeof entry === "object" && "group" in entry
      ? { group: entry.group, items: entry.items.map((item) => parsedItem(item)) }
      : parsedItem(entry),
  );
}
