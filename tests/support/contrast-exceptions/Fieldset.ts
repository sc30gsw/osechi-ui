import {
  border,
  bothSchemes,
  componentPart,
  excused,
  rootPart,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const fieldsetContrast: PartContrast = {
  exceptions: [
    ...excused(
      "edge",
      border,
      "--osechi-color-body",
      bothSchemes,
      componentPart("Fieldset", rootPart, '[data-variant="default"]'),
    ),
    ...excused(
      "edge",
      border,
      "--osechi-color-surface",
      bothSchemes,
      componentPart("Fieldset", rootPart, '[data-variant="filled"]'),
    ),
  ],
};
