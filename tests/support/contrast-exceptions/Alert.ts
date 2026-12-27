import { stableClass } from "#/packages/core/src/stable-class.ts";
import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const alertContrast: PartContrast = {
  exceptions: ["default", "white"].flatMap((variant) =>
    excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("Alert", "message", `[data-variant="${variant}"]`),
    ).map((exception) => ({ ...exception, checkedByAxe: true as const })),
  ),
  labels: [stableClass("Alert", "label")],
  labelsWhenFilled: [stableClass("Alert", "message")],
};
