import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const breadcrumbsContrast: PartContrast = {
  exceptions: excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart("Breadcrumbs", "separator", "default"),
  ),
};
