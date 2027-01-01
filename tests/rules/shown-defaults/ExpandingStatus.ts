import type { LibraryExports } from "#/scripts/library-exports.ts";

export const expandingStatusDefaults = {
  ExpandingStatus: {
    closeOnClickOutside: "true",
    closeOnEscape: "true",
    position: '"static"',
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
