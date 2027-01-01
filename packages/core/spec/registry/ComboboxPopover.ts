import { comboboxPopoverSpec } from "#/spec/ComboboxPopover.ts";
import { comboboxPopoverLook } from "#/spec/look/ComboboxPopover.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const comboboxPopoverRows = {
  ComboboxPopover: {
    function: { written: comboboxPopoverSpec },
    look: { written: comboboxPopoverLook },
  },
  ComboboxPopoverTarget: { coveredBy: "ComboboxPopover" },
} as const satisfies RegistryRows;

type Own = typeof comboboxPopoverRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
