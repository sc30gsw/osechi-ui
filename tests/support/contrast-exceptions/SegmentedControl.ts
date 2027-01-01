import { stableClass } from "#/packages/core/src/stable-class.ts";
import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const segmentedControlContrast: PartContrast = {
  exceptions: excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart("SegmentedControl", "label", ":not([data-active])"),
  ),
  labels: [
    stableClass("SegmentedControl", "innerLabel"),
    `${stableClass("SegmentedControl", "innerLabel")} *`,
  ],
};
