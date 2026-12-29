import { bothSchemes, excused, type PartContrast, rootOf } from "#/tests/support/contrast-parts.ts";

const page = "--osechi-color-body";

export const dataListContrast: PartContrast = {
  exceptions: [
    ...excused("text", "--osechi-color-muted", page, ["light"], rootOf("DataListItemLabel")),
    ...excused("edge", "--osechi-color-separator", page, bothSchemes, rootOf("DataListItem")),
  ],
};
