import { tabsLook } from "#/spec/look/Tabs.ts";
import { tabsSpec } from "#/spec/Tabs.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const tabsRows = {
  Tabs: { function: { written: tabsSpec }, look: { written: tabsLook } },
  TabsIndicator: { coveredBy: "Tabs" },
  TabsList: { coveredBy: "Tabs" },
  TabsPanel: { coveredBy: "Tabs" },
  TabsTab: { coveredBy: "Tabs" },
} as const satisfies RegistryRows;

type Own = typeof tabsRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
