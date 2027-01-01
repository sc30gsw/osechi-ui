import type { LibraryExports } from "#/scripts/library-exports.ts";

export const undoButtonDefaults = {
  UndoButton: { component: '"button"', undoDuration: "6000" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
