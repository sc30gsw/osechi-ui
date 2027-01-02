import { stableClass } from "#/packages/core/src/stable-class.ts";
import {
  componentPart,
  excused,
  type PartContrast,
  rootOf,
} from "#/tests/support/contrast-parts.ts";

const mutedText = [
  rootOf("MenuLabel"),
  componentPart("MenuItem", "indicator", "default"),
  componentPart("MenuCheckboxItem", "indicator", "default"),
  componentPart("MenuRadioItem", "indicator", "default"),
  componentPart("MenuItem", "description", "default"),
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
