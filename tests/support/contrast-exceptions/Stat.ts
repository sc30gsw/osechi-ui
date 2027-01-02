import {
  componentPart,
  excused,
  type PartContrast,
  rootOf,
} from "#/tests/support/contrast-parts.ts";

export const statContrast: PartContrast = {
  exceptions: [
    rootOf("StatDiff"),
    rootOf("StatIcon"),
    rootOf("StatLabel"),
    componentPart("StatValue", "prefix", "default"),
    componentPart("StatValue", "suffix", "default"),
  ].flatMap((part) =>
    excused("text", "--osechi-color-muted", "--osechi-color-body", ["light"], part),
  ),
};
