import { componentPart, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const pillContrast: PartContrast = {
  inactiveText: [componentPart("Pill", "label", "[data-disabled]")],
};
