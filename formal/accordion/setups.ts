import type { AccordionSetup } from "#/apps/playground/src/sections/accordion-setups.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export const accordionModel = formalModels.accordion;

const modelledControls = 3;

export function accordionStartOf(setup: AccordionSetup): Record<string, TlaValue> {
  if (setup.items.length !== modelledControls) {
    throw new Error(
      `${accordionModel} models ${modelledControls} controls, and the setup has ${setup.items.length} items. Give the setup ${modelledControls} items, or change the model's size, its pressControl actions and its properties.`,
    );
  }
  return {
    size: setup.items.length,
    disabled: setup.items.flatMap(({ disabled }, index) => (disabled ? [index] : [])),
    multiple: setup.multiple,
    keepsOne: setup.disableCollapse,
    loop: setup.loop,
  };
}
