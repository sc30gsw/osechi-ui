import { stableClass } from "#/packages/core/src/stable-class.ts";
import {
  border,
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
  rootPart,
} from "#/tests/support/contrast-parts.ts";

export const alertContrast: PartContrast = {
  exceptions: [
    ...excused(
      "edge",
      border,
      "--osechi-color-surface",
      bothSchemes,
      componentPart("Alert", rootPart, '[data-variant="default"]'),
    ),
    ...["default", "white"].flatMap((variant) =>
      excused(
        "text",
        "--osechi-color-muted",
        "--osechi-color-body",
        ["light"],
        componentPart("Alert", "message", `[data-variant="${variant}"]`),
      ).map((exception) => ({ ...exception, checkedByAxe: true as const })),
    ),
  ],
  labels: [stableClass("Alert", "label")],
  labelsWhenFilled: [stableClass("Alert", "message")],
};
