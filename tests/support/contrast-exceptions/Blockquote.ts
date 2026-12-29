import {
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const blockquoteContrast: PartContrast = {
  exceptions: [
    ...excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("Blockquote", "cite", "default"),
    ),
    ...excused(
      "text",
      "--osechi-color-primary-contrast",
      "--osechi-color-primary-6",
      bothSchemes,
      componentPart("Blockquote", "icon", '[data-icon-position="line"]'),
    ),
    ...excused(
      "edge",
      "--osechi-color-primary-3",
      "--osechi-color-body",
      bothSchemes,
      componentPart("Blockquote", "root", '[data-icon-position="line"]'),
    ),
  ],
};
