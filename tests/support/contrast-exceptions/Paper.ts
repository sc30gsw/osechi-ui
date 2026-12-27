import {
  border,
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
  rootOf,
  rootPart,
} from "#/tests/support/contrast-parts.ts";

const canBePressed =
  ':any-link:not([data-disabled], [aria-disabled="true"]), :enabled:not(fieldset, input, textarea, select, option, optgroup, [data-disabled], [aria-disabled="true"])';

export const paperContrast: PartContrast = {
  exceptions: [
    ...excused("edge", border, "--osechi-color-surface", bothSchemes, rootOf("Paper")),
    ...["hover", "active"].flatMap((state) =>
      excused(
        "edge",
        border,
        "--osechi-color-surface-tertiary",
        bothSchemes,
        componentPart("Paper", rootPart, `:is(${canBePressed}):${state}`),
      ),
    ),
  ],
};
