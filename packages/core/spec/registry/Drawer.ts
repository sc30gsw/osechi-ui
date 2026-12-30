import { drawerLook } from "#/spec/look/Drawer.ts";
import { drawerSpec } from "#/spec/Drawer.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const drawerRows = {
  Drawer: {
    function: { written: drawerSpec },
    look: { written: drawerLook },
  },
  DrawerBody: { coveredBy: "Drawer" },
  DrawerCloseButton: { coveredBy: "Drawer" },
  DrawerContent: { coveredBy: "Drawer" },
  DrawerFooter: { coveredBy: "Drawer" },
  DrawerHeader: { coveredBy: "Drawer" },
  DrawerOverlay: { coveredBy: "Drawer" },
  DrawerRoot: { coveredBy: "Drawer" },
  DrawerTitle: { coveredBy: "Drawer" },
} as const satisfies RegistryRows;

type Own = typeof drawerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
