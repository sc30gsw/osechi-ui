import {
  border,
  bothSchemes,
  excused,
  rootOf,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const paperContrast: PartContrast = {
  exceptions: [...excused("edge", border, "--osechi-color-surface", bothSchemes, rootOf("Paper"))],
};
