import {
  border,
  bothSchemes,
  componentPart,
  excused,
  rootOf,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const radioContrast: PartContrast = {
  exceptions: [
    componentPart("Radio", "radio", "default"),
    rootOf("RadioCard"),
    rootOf("RadioIndicator"),
  ].flatMap((part) => excused("edge", border, "--osechi-color-body", bothSchemes, part)),
  drawnOverAPart: [
    { component: "Radio", name: "icon", part: "radio", shownIn: ":checked" },
    { component: "RadioIndicator", name: "icon", part: "root", shownIn: "[data-checked]" },
  ],
};
