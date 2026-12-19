import type * as Library from "#/packages/core/src/index.ts";

export const colorSchemeScriptDefaults = {
  ColorSchemeScript: {
    defaultColorScheme: '"light"',
    localStorageKey: '"osechi-color-scheme-value"',
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
