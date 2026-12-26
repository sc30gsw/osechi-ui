import type { LibraryExports } from "#/scripts/library-exports.ts";

export const decadeLevelDefaults = {
  DecadeLevel: { decadeLabelFormat: '"YYYY"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
