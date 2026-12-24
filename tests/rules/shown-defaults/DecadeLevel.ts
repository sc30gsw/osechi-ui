import type { LibraryExports } from "#/packages/core/spec/library.ts";

export const decadeLevelDefaults = {
  DecadeLevel: { decadeLabelFormat: '"YYYY"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
