import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const blockquoteContrast: PartContrast = {
  exceptions: [
    ...excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("Blockquote", "cite", "default"),
    ),
  ],
};
