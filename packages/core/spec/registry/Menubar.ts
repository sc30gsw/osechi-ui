import { menubarLook } from "#/spec/look/Menubar.ts";
import { menubarSpec } from "#/spec/Menubar.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const menubarRows = {
  Menubar: { function: { written: menubarSpec }, look: { written: menubarLook } },
  MenubarDropdown: { coveredBy: "Menubar" },
  MenubarMenu: { coveredBy: "Menubar" },
  MenubarTarget: { coveredBy: "Menubar" },
} as const satisfies RegistryRows;

type Own = typeof menubarRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
