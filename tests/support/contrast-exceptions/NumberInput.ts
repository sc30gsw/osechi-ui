import {
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

const line = "--osechi-color-separator";
const reached = [":hover:not(:disabled)", ":active:not(:disabled)"];

export const numberInputContrast: PartContrast = {
  exceptions: [
    ...["default", "[data-error]"].flatMap((condition) =>
      excused(
        "edge",
        line,
        "--osechi-color-body",
        bothSchemes,
        componentPart("NumberInput", "control", condition),
      ),
    ),
    ...reached.flatMap((condition) =>
      excused(
        "edge",
        line,
        "--osechi-color-default-hover",
        bothSchemes,
        componentPart("NumberInput", "control", condition),
      ),
    ),
  ],
};
