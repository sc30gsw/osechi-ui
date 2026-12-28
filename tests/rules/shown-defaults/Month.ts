import type { LibraryExports } from "#/scripts/library-exports.ts";

export const monthDefaults = {
  Month: { withCellSpacing: "true" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
