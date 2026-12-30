import type { PartContrast } from "#/tests/support/contrast-parts.ts";

export const checkboxContrast: PartContrast = {
  drawnOverAPart: [
    { component: "Checkbox", name: "icon", part: "input", shownIn: ":checked" },
    { component: "Checkbox", name: "icon", part: "input", shownIn: "[data-indeterminate]" },
    { component: "CheckboxIndicator", name: "icon", part: "root", shownIn: "[data-checked]" },
  ],
};
