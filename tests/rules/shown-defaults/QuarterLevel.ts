import type { LibraryExports } from "#/packages/core/spec/library.ts";

export const quarterLevelDefaults = {
  QuarterLevel: { yearLabelFormat: '"YYYY"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
