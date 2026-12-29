import {
  bothSchemes,
  componentPart,
  excused,
  rootPart,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const accordionContrast: PartContrast = {
  exceptions: [
    ...excused(
      "edge",
      "--osechi-color-separator",
      "--osechi-color-body",
      bothSchemes,
      componentPart(
        "AccordionItem",
        rootPart,
        ':is([data-variant="default"], [data-variant="contained"]):not(:last-child)',
      ),
    ),
  ],
};
