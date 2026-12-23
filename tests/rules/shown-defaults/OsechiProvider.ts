import type * as Library from "#/packages/core/src/index.ts";

export const osechiProviderDefaults = {
  OsechiProvider: {
    cssVariablesSelector: '":root"',
    defaultColorScheme: '"light"',
    inherit: "true",
    withCssVariables: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
