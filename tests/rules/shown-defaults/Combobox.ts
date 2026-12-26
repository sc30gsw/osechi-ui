import type * as Library from "#/packages/core/src/index.ts";

export const comboboxDefaults = {
  Combobox: {
    keepMounted: "true",
    keepMountedMode: '"display-none"',
    readOnly: "false",
    resetSelectionOnOptionHover: "false",
    size: '"sm"',
    width: '"target"',
    withinPortal: "true",
  },
  ComboboxTarget: {
    autocomplete: '"off"',
    targetType: '"input"',
    withAriaAttributes: "true",
    withExpandedAttribute: "false",
    withKeyboardNavigation: "true",
  },
  ComboboxEventsTarget: {
    autocomplete: '"off"',
    targetType: '"input"',
    withAriaAttributes: "true",
    withExpandedAttribute: "false",
    withKeyboardNavigation: "true",
  },
  ComboboxHiddenInput: { valuesDivider: '","' },
  ComboboxSearch: {
    withAriaAttributes: "true",
    withKeyboardNavigation: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
