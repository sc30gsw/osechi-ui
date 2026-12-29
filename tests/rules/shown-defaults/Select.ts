import type * as Library from "#/packages/core/src/index.ts";

export const selectDefaults = {
  Select: {
    allowDeselect: "true",
    autoSelectOnBlur: "false",
    checkIconPosition: '"left"',
    clearSectionMode: '"both"',
    clearable: "false",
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
    withScrollArea: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
