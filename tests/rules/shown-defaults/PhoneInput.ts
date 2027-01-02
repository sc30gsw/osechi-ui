import type * as Library from "#/packages/core/src/index.ts";

export const phoneInputDefaults = {
  PhoneInput: {
    autocomplete: '"off"',
    international: "true",
    maxDropdownHeight: "250",
    nationalPrefixBehavior: '"auto"',
    searchPlaceholder: '"Search countries"',
    searchable: "true",
    selectCountryLabel: '"Select country"',
    size: '"sm"',
    valueFormat: '"international"',
    withChevron: "false",
    withCountryAutoDetect: "false",
    withExtension: "false",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
