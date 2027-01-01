import {
  border,
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const pickerPresetsContrast: PartContrast = {
  exceptions: excused(
    "edge",
    border,
    "--osechi-color-body",
    bothSchemes,
    componentPart("internal-picker-presets", "presetsList", "default"),
  ),
};
