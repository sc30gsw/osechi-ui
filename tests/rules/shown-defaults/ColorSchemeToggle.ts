import type { LibraryExports } from "#/scripts/library-exports.ts";

export const colorSchemeToggleDefaults = {
  ColorSchemeToggle: { animated: "true", transitionDuration: "400" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
