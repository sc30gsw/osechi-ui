import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const filterOptionsContrast: PartContrast = {
  exceptions: excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart("internal-filter-options", "filterOptionCount", "default"),
  ),
};
