import {
  border,
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const pickerStylesContrast: PartContrast = {
  exceptions: excused(
    "edge",
    border,
    "--osechi-color-body",
    bothSchemes,
    componentPart("internal-picker-styles", "presetsList", "default"),
  ),
};
