import type { LibraryExports } from "#/packages/core/spec/library.ts";

export const monthDefaults = {
  Month: { withCellSpacing: "true" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
