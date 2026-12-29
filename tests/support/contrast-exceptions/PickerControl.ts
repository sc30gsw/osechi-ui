import { contrastShade, paletteToken } from "#/packages/core/src/color-table.ts";
import {
  bothSchemes,
  componentPart,
  excused,
  rootPart,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const pickerControlContrast: PartContrast = {
  exceptions: [
    ...excused(
      "text",
      paletteToken("primary", contrastShade),
      paletteToken("primary", "6"),
      bothSchemes,
      componentPart("PickerControl", rootPart, "[data-selected]"),
    ),
    ...excused(
      "text",
      paletteToken("primary", contrastShade),
      paletteToken("primary", "7"),
      bothSchemes,
      componentPart("PickerControl", rootPart, "[data-selected]:hover"),
    ),
  ],
};
