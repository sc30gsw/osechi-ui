import type * as Library from "#/packages/core/src/index.ts";

export const comboboxPopoverDefaults = {
  ComboboxPopover: {
    allowDeselect: "true",
    checkIconPosition: '"left"',
    hiddenInputValuesDivider: '","',
    maxDropdownHeight: "220",
    multiple: "false",
    searchPlaceholder: '"Search..."',
    searchable: "false",
    selectFirstOptionOnDropdownOpen: "false",
    withAlignedLabels: "false",
    withCheckIcon: "true",
    withScrollArea: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
