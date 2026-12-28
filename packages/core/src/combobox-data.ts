export type ComboboxItem = {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean | undefined;
};

type ComboboxGroup<Item> = {
  readonly group: string;
  readonly items: readonly Item[];
};

type ComboboxEntry = string | (Omit<ComboboxItem, "label"> & { readonly label?: string });

export type ComboboxData = readonly (ComboboxEntry | ComboboxGroup<ComboboxEntry>)[];

export type ParsedComboboxGroup = ComboboxGroup<ComboboxItem>;

export type ParsedComboboxData = readonly (ComboboxItem | ParsedComboboxGroup)[];

function parsedItem(entry: ComboboxEntry): ComboboxItem {
  if (typeof entry !== "object") return { value: String(entry), label: String(entry) };
  return { ...entry, label: entry.label ?? String(entry.value) };
}

export function parsedComboboxData(data: ComboboxData | null | undefined): ParsedComboboxData {
  return (data ?? []).map((entry) =>
    typeof entry === "object" && "group" in entry
      ? { group: entry.group, items: entry.items.map((item) => parsedItem(item)) }
      : parsedItem(entry),
  );
}
