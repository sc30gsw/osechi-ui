import type { LibraryExports } from "#/scripts/library-exports.ts";

export const sendButtonDefaults = {
  SendButton: { resetAfter: "2000" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
