import { stableClass } from "#/packages/core/src/stable-class.ts";
import {
  componentPart,
  excused,
  type PartContrast,
  rootOf,
} from "#/tests/support/contrast-parts.ts";

const mutedText = [
  rootOf("MenuLabel"),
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
  labelsWhenFilled: [stableClass("MenuItem", "label"), stableClass("MenuItem", "description")],
};
