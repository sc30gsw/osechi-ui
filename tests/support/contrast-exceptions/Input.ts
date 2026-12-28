import {
  border,
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const inputContrast: PartContrast = {
  exceptions: [
    ...excused(
      "edge",
      border,
      "--osechi-color-body",
      bothSchemes,
      componentPart("Input", "input", "default"),
    ),
  ],
};
