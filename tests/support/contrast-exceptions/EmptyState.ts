import { excused, type PartContrast, rootOf } from "#/tests/support/contrast-parts.ts";

export const emptyStateContrast: PartContrast = {
  exceptions: excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    rootOf("EmptyStateDescription"),
  ),
};
