import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const colorPickerContrast: PartContrast = {
  exceptions: excused(
    "edge",
    "white",
    "--osechi-color-body",
    ["light"],
    componentPart("ColorPicker", "thumb", "default"),
  ),
};
