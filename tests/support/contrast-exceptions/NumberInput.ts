import {
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

const line = "--osechi-color-separator";
const pressed = ":active:not(:disabled)";

export const numberInputContrast: PartContrast = {
  exceptions: [
    ...excused(
      "edge",
      line,
      "--osechi-color-body",
      bothSchemes,
      componentPart("NumberInput", "control", "default"),
    ),
    ...excused(
      "edge",
      line,
      "--osechi-color-default-hover",
      bothSchemes,
      componentPart("NumberInput", "control", pressed),
    ),
  ],
};
