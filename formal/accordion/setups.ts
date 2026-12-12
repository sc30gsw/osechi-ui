import type { AccordionSetup } from "#/apps/playground/src/sections/accordion-setups.ts";
import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export function accordionStartOf(setup: AccordionSetup): Record<string, TlaValue> {
  return {
    size: setup.items.length,
    disabled: setup.items.flatMap(({ disabled }, index) => (disabled ? [index] : [])),
    multiple: setup.multiple,
    keepsOne: setup.disableCollapse,
    loop: setup.loop,
  };
}
