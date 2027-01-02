import { toolbarLook } from "#/spec/look/Toolbar.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { toolbarSpec } from "#/spec/Toolbar.ts";

export const toolbarRows = {
  Toolbar: { function: { written: toolbarSpec }, look: { written: toolbarLook } },
  ToolbarDivider: { coveredBy: "Toolbar" },
  ToolbarGroup: { coveredBy: "Toolbar" },
  ToolbarToggle: { coveredBy: "Toolbar" },
  ToolbarToggleGroup: { coveredBy: "Toolbar" },
  ToolbarToggleItem: { coveredBy: "Toolbar" },
} as const satisfies RegistryRows;

type Own = typeof toolbarRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
