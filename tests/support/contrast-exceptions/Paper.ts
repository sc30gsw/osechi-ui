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
  ':is(:any-link, :enabled:not(fieldset, input, textarea, select, option, optgroup)):not([data-disabled], [aria-disabled="true"])';

export const paperContrast: PartContrast = {
  exceptions: [
    ...excused("edge", border, "--osechi-color-surface", bothSchemes, rootOf("Paper")),
    ...["hover", "active"].flatMap((state) =>
      excused(
        "edge",
        border,
        "--osechi-color-surface-tertiary",
        bothSchemes,
        componentPart("Paper", rootPart, `${canBePressed}:${state}`),
      ),
    ),
  ],
};
