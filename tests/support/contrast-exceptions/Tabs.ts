import {
  border,
  bothSchemes,
  excused,
  rootOf,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const tabsContrast: PartContrast = {
  exceptions: [...excused("edge", border, "--osechi-color-body", bothSchemes, rootOf("TabsList"))],
};
