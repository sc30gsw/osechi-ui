import { stableClass } from "#/packages/core/src/stable-class.ts";
import {
  componentPart,
  excused,
  type PartContrast,
  rootOf,
} from "#/tests/support/contrast-parts.ts";

const markOf = (item: "MenuItem" | "MenuCheckboxItem" | "MenuRadioItem") => [
  componentPart(item, "indicator", "default"),
  componentPart(item, "indicator", '[data-variant="filled"]'),
];

const mutedText = [
  rootOf("MenuLabel"),
  ...markOf("MenuItem"),
  ...markOf("MenuCheckboxItem"),
  ...markOf("MenuRadioItem"),
  componentPart("MenuItem", "description", "default"),
  componentPart("MenuItem", "description", '[data-variant="filled"]'),
  componentPart("MenuItem", "description", '[data-variant="subtle"][data-with-color]'),
];

export const menuContrast: PartContrast = {
  exceptions: mutedText
    .flatMap((part) =>
      excused("text", "--osechi-color-muted", "--osechi-color-body", ["light"], part),
    )
    .map((exception) => ({ ...exception, checkedByAxe: true as const })),
  labelsWhenFilled: [
    stableClass("MenuItem", "label"),
    stableClass("MenuItem", "description"),
    stableClass("MenuItem", "indicator"),
    stableClass("MenuCheckboxItem", "label"),
    stableClass("MenuCheckboxItem", "indicator"),
    stableClass("MenuRadioItem", "label"),
    stableClass("MenuRadioItem", "indicator"),
  ],
};
