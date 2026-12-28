import { comboboxSpec } from "#/spec/Combobox.ts";
import { comboboxLook } from "#/spec/look/Combobox.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const comboboxRows = {
  Combobox: { function: { written: comboboxSpec }, look: { written: comboboxLook } },
  ComboboxChevron: { coveredBy: "Combobox" },
  ComboboxClearButton: { coveredBy: "Combobox" },
  ComboboxDropdown: { coveredBy: "Combobox" },
  ComboboxDropdownTarget: { coveredBy: "Combobox" },
  ComboboxEmpty: { coveredBy: "Combobox" },
  ComboboxEventsTarget: { coveredBy: "Combobox" },
  ComboboxFooter: { coveredBy: "Combobox" },
  ComboboxGroup: { coveredBy: "Combobox" },
  ComboboxHeader: { coveredBy: "Combobox" },
  ComboboxHiddenInput: { coveredBy: "Combobox" },
  ComboboxOption: { coveredBy: "Combobox" },
  ComboboxOptions: { coveredBy: "Combobox" },
  ComboboxSearch: { coveredBy: "Combobox" },
  ComboboxTarget: { coveredBy: "Combobox" },
} as const satisfies RegistryRows;

type Own = typeof comboboxRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
