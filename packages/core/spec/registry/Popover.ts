import type { RegistryRows } from "#/spec/registry.ts";

export const popoverRows = {
  Popover: {
    function: { writtenBy: "Popover 1" },
    look: { writtenBy: "Popover 1" },
  },
  PopoverDropdown: { coveredBy: "Popover" },
  PopoverTarget: { coveredBy: "Popover" },
} as const satisfies RegistryRows;

type Own = typeof popoverRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
