import type { LibraryExports } from "#/scripts/library-exports.ts";

export const decadeLevelGroupDefaults = {
  DecadeLevelGroup: { numberOfColumns: "1" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
