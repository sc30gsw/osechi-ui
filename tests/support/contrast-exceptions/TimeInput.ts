import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const timeInputContrast: PartContrast = {
  exceptions: ["input::-webkit-datetime-edit-text", "input::before"].flatMap((part) =>
    excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("TimeInput", part, "default"),
    ),
  ),
};
