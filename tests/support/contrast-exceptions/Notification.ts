import {
  border,
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
  rootOf,
} from "#/tests/support/contrast-parts.ts";

export const notificationContrast: PartContrast = {
  exceptions: [
    ...excused("edge", border, "--osechi-color-overlay", bothSchemes, rootOf("Notification")),
    ...excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("Notification", "description", "[data-with-title]"),
    ).map((exception) => ({ ...exception, checkedByAxe: true as const })),
  ],
};
