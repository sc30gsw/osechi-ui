import type * as Library from "#/packages/core/src/index.ts";

export const listboxDefaults = {
  Listbox: {
    allowDeselect: "true",
    checkIconPosition: '"left"',
    disabled: "false",
    hiddenInputValuesDivider: '","',
    labelElement: '"div"',
    readOnly: "false",
    required: "false",
    searchPlaceholder: '"Search"',
    searchable: "false",
    size: '"sm"',
    withAlignedLabels: "true",
    withCheckIcon: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
