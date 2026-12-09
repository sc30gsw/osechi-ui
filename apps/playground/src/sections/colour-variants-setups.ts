import type { ButtonProps, OsechiTheme } from "@osechi/core";

export const colourVariantsSection = "Colour and variants";

export const colourVariantsValues = {
  href: "#colour-variants",
  themedId: "colour-variants-themed",
  whiteColor: "red",
  gradient: { from: "grape", to: "orange", deg: 135 },
  primaryShade: 8,
  shadeReference: "blue.8",
  defaultGradient: { from: "teal", to: "lime", deg: 90 },
} as const satisfies {
  href: string;
  themedId: string;
  whiteColor: ButtonProps["color"];
  gradient: ButtonProps["gradient"];
  primaryShade: OsechiTheme["primaryShade"];
  shadeReference: ButtonProps["color"];
  defaultGradient: OsechiTheme["defaultGradient"];
};

export const colourVariantsNames = {
  link: "Colour and variants",
  white: "White on red",
  defaultGradient: "Default gradient",
  givenGradient: "Given gradient",
  orange: "Orange",
  yellow: "Yellow",
  withoutAutoContrast: "Yellow without auto contrast",
  primaryShade: "Filled at the theme's primary shade",
  shadeReference: "Filled blue.8",
  themedGradient: "The theme's default gradient",
  field: "Field with a focus ring",
  disabledField: "Disabled field",
};
