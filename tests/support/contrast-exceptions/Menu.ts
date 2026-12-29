import { type PartContrast, rootOf, excused } from "#/tests/support/contrast-parts.ts";

export const menuContrast: PartContrast = {
  exceptions: excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    rootOf("MenuLabel"),
  ).map((exception) => ({ ...exception, checkedByAxe: true as const })),
};
