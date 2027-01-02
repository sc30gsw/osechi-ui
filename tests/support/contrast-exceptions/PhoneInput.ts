import { paletteToken } from "#/packages/core/src/color-table.ts";
import {
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

const reached = [":hover:not(:disabled)", ":active:not(:disabled)"];

export const phoneInputContrast: PartContrast = {
  exceptions: [
    ...excused(
      "edge",
      "--osechi-color-separator",
      "--osechi-color-body",
      bothSchemes,
      componentPart("PhoneInput", "divider", "default"),
    ),
    ...reached.flatMap((condition) =>
      excused(
        "edge",
        paletteToken("primary", "6"),
        "--osechi-color-default-hover",
        ["light"],
        componentPart("PhoneInput", "countryButton", condition),
      ),
    ),
  ],
};
