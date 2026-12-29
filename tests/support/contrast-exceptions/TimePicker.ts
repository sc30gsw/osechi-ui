import { contrastShade, paletteToken } from "#/packages/core/src/color-table.ts";
import {
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

const chosen = [
  ["6", "[data-active]"],
  ["7", "[data-active]:hover:not([data-disabled])"],
  ["7", "[data-active]:active:not([data-disabled])"],
] as const;

export const timePickerContrast: PartContrast = {
  exceptions: [
    ...excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("TimePicker", "presetsGroupLabel", "default"),
    ).map((exception) => ({ ...exception, checkedByAxe: true as const })),
    ...["control", "presetControl"].flatMap((part) =>
      chosen.flatMap(([shade, condition]) =>
        excused(
          "text",
          paletteToken("primary", contrastShade),
          paletteToken("primary", shade),
          bothSchemes,
          componentPart("TimePicker", part, condition),
        ),
      ),
    ),
  ],
};
