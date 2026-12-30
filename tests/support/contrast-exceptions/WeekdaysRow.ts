import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const weekdaysRowContrast: PartContrast = {
  exceptions: [
    ...excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("WeekdaysRow", "weekday", "default"),
    ),
  ],
};
