import {
  border,
  bothSchemes,
  componentPart,
  excused,
  rootPart,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const fieldsetContrast: PartContrast = {
  exceptions: (
    [
      ["default", "--osechi-color-surface"],
      ["filled", "--osechi-color-fill"],
    ] as const
  ).flatMap(([variant, ground]) =>
    excused(
      "edge",
      border,
      ground,
      bothSchemes,
      componentPart(
        "Fieldset",
        rootPart,
        `[data-variant="${variant}"][data-legend-placement="border"]`,
      ),
    ),
  ),
};
