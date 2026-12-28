import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const timeInputContrast: PartContrast = {
  exceptions: [
    ...excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("TimeInput", "input::-webkit-datetime-edit-text", "default"),
    ),
  ],
};
