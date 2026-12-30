import { bothSchemes, excused, rootOf, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const cardContrast: PartContrast = {
  exceptions: [
    ...excused(
      "edge",
      "--osechi-color-separator",
      "--osechi-color-body",
      bothSchemes,
      rootOf("CardSection"),
    ),
  ],
};
