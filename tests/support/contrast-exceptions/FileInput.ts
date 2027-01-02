import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const fileInputContrast: PartContrast = {
  exceptions: excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart("internal-file-input-icon", "clip", "default"),
  ),
};
