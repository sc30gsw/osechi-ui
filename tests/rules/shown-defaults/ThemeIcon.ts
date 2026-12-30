import type * as Library from "#/packages/core/src/index.ts";

export const themeIconDefaults = {
  ThemeIcon: { variant: '"filled"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
