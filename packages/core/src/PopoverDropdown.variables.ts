import { defineVariables } from "#/src/variables.ts";

export const popoverDropdownVariables = defineVariables("PopoverDropdown", {
  "popover-radius": { kind: "length", scale: "radius", responsive: false },
  "popover-shadow": { kind: "raw", scale: "shadow", responsive: false },
});
