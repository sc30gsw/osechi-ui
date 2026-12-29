import type * as Library from "#/packages/core/src/index.ts";

export const autocompleteDefaults = {
  Autocomplete: {
    autoSelectOnBlur: "false",
    clearSectionMode: '"both"',
    clearable: "false",
    maxDropdownHeight: "220",
    openOnFocus: "true",
    readOnly: "false",
    selectFirstOptionOnChange: "false",
    selectFirstOptionOnDropdownOpen: "false",
    size: '"sm"',
    withScrollArea: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
