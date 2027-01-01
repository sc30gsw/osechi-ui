import { colorSchemeToggleSpec } from "#/spec/ColorSchemeToggle.ts";
import { colorSchemeToggleLook } from "#/spec/look/ColorSchemeToggle.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const colorSchemeToggleRows = {
  ColorSchemeToggle: {
    function: { written: colorSchemeToggleSpec },
    look: { written: colorSchemeToggleLook },
  },
} as const satisfies RegistryRows;

type Own = typeof colorSchemeToggleRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
