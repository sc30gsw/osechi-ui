import type { LibraryExports } from "#/scripts/library-exports.ts";

export const holdConfirmDefaults = {
  HoldConfirm: { holdDuration: "1000", resetAfter: "2000" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
