import { excused, type PartContrast, rootOf } from "#/tests/support/contrast-parts.ts";

export const modalContrast: PartContrast = {
  exceptions: excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    rootOf("ModalBody"),
  ).map((exception) => ({ ...exception, checkedByAxe: true as const })),
};
