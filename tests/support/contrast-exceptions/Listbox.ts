import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const listboxContrast: PartContrast = {
  exceptions: ["groupLabel", "empty"].flatMap((part) =>
    excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("Listbox", part, "default"),
    ),
  ),
};
