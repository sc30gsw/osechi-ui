import type * as Library from "#/packages/core/src/index.ts";

export const tagsInputDefaults = {
  TagsInput: {
    acceptValueOnBlur: "true",
    allowDuplicates: "false",
    clearSectionMode: '"both"',
    clearable: "false",
    hiddenInputValuesDivider: '","',
    maxDropdownHeight: "220",
    openOnFocus: "true",
    readOnly: "false",
    selectFirstOptionOnChange: "false",
    selectFirstOptionOnDropdownOpen: "false",
    size: '"sm"',
    withPillsReorder: "false",
    withScrollArea: "true",
    wrapPills: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
