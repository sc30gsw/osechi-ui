import {
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const dividerContrast: PartContrast = {
  exceptions: [
    ...["root", "label::before", "label::after"].flatMap((part) =>
      excused(
        "edge",
        "--osechi-color-separator",
        "--osechi-color-body",
        bothSchemes,
        componentPart("Divider", part, "default"),
      ),
    ),
    ...excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("Divider", "label", "default"),
    ),
  ],
};
