import type { LibraryExports } from "#/scripts/library-exports.ts";

export const timeValueDefaults = {
  TimeValue: { format: '"24h"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
