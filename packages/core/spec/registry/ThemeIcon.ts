import { themeIconSpec } from "#/spec/ThemeIcon.ts";
import { themeIconLook } from "#/spec/look/ThemeIcon.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const themeIconRows = {
  ThemeIcon: { function: { written: themeIconSpec }, look: { written: themeIconLook } },
} as const satisfies RegistryRows;

type Own = typeof themeIconRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
