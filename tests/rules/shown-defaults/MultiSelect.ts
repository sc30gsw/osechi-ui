import type * as Library from "#/packages/core/src/index.ts";

export const multiSelectDefaults = {
  MultiSelect: {
    checkIconPosition: '"left"',
    clearSearchOnChange: "true",
    clearSectionMode: '"both"',
    clearable: "false",
    hiddenInputValuesDivider: '","',
    hidePickedOptions: "false",
    maxDropdownHeight: "220",
    openOnFocus: "true",
    readOnly: "false",
    rightSectionPointerEvents: '"none"',
    searchable: "false",
    selectFirstOptionOnChange: "false",
    selectFirstOptionOnDropdownOpen: "false",
    size: '"sm"',
    withAlignedLabels: "false",
    withCheckIcon: "true",
    withPillsReorder: "false",
    withScrollArea: "true",
    wrapPills: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
