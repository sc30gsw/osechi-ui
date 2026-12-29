import { componentPart, rootPart, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const pillContrast: PartContrast = {
  inactiveText: [
    `${componentPart("Pill", rootPart, "[data-disabled]")} ${componentPart("Pill", "label", "default")}`,
  ],
};
