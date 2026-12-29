import { menuLook } from "#/spec/look/Menu.ts";
import { menuSpec } from "#/spec/Menu.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const menuRows = {
  Menu: { function: { written: menuSpec }, look: { written: menuLook } },
  MenuDivider: { coveredBy: "Menu" },
  MenuDropdown: { coveredBy: "Menu" },
  MenuItem: { coveredBy: "Menu" },
  MenuLabel: { coveredBy: "Menu" },
  MenuTarget: { coveredBy: "Menu" },
} as const satisfies RegistryRows;

type Own = typeof menuRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
