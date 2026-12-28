import { contrastShade, paletteToken } from "#/packages/core/src/color-table.ts";
import {
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

const chosenTime = (pointed = "") =>
  componentPart("TimeGrid", "control", `[data-active]${pointed}`);
const chosenText = paletteToken("primary", contrastShade);

export const timeGridContrast: PartContrast = {
  exceptions: [
    ...excused("text", chosenText, paletteToken("primary", "6"), bothSchemes, chosenTime()),
    ...[":hover", ":active"].flatMap((pointed) =>
      excused(
        "text",
        chosenText,
        paletteToken("primary", "7"),
        bothSchemes,
        chosenTime(`${pointed}:not(:disabled, [data-disabled])`),
      ),
    ),
  ],
};
