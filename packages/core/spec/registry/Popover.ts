import { popoverLook } from "#/spec/look/Popover.ts";
import { popoverSpec } from "#/spec/Popover.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const popoverRows = {
  Popover: {
    function: { written: popoverSpec },
    look: { written: popoverLook },
  },
  PopoverContextMenu: { coveredBy: "Popover" },
  PopoverDropdown: { coveredBy: "Popover" },
  PopoverGroup: { coveredBy: "Popover" },
  PopoverScrollArea: { coveredBy: "Popover" },
  PopoverTarget: { coveredBy: "Popover" },
} as const satisfies RegistryRows;

type Own = typeof popoverRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
