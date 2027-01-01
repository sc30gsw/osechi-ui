import type { LibraryExports } from "#/scripts/library-exports.ts";

export const slideConfirmDefaults = {
  SlideConfirm: { confirmThreshold: "0.95", resetAfter: "2000", size: '"md"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
