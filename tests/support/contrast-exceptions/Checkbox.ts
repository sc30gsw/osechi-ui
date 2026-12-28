import {
  border,
  bothSchemes,
  componentPart,
  excused,
  rootOf,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const checkboxContrast: PartContrast = {
  exceptions: [
    componentPart("Checkbox", "input", "default"),
    rootOf("CheckboxCard"),
    rootOf("CheckboxIndicator"),
  ].flatMap((part) => excused("edge", border, "--osechi-color-body", bothSchemes, part)),
  drawnOverAPart: [
    { component: "Checkbox", name: "icon", part: "input", shownIn: ":checked" },
    { component: "Checkbox", name: "icon", part: "input", shownIn: "[data-indeterminate]" },
    { component: "CheckboxIndicator", name: "icon", part: "root", shownIn: "[data-checked]" },
  ],
};
